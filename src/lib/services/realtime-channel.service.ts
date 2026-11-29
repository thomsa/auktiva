/**
 * Auction channel keys: reading the current key, rotating it when a member
 * loses access, and telling the remaining members to move to the new
 * channel names.
 *
 * Revocation has two parts. Rotation (here) stops every publish to the old
 * channel names, which also cuts off sockets that never signed in.
 * `terminateUserConnections` closes the signed-in sockets of the user who
 * lost access, so their open pages see the change at once.
 */

import { prisma } from "@/lib/prisma";
import type { EventPayloadMap } from "@/lib/realtime/events";
import {
  Channels,
  Events,
  isRealtimeEnabled,
  publish,
  publishToMany,
} from "@/lib/realtime";
import { runInBackground } from "@/lib/realtime/background";
import { generateChannelKey } from "@/lib/realtime/channel-key";

/** The Prisma calls a rotation needs, from the client or a transaction. */
export interface ChannelKeyWriter {
  auction: {
    update(args: {
      where: { id: string };
      data: { channelKey: string };
      select: { channelKey: true };
    }): Promise<{ channelKey: string }>;
  };
}

/** The auction's current channel key, or null when it does not exist. */
export async function getAuctionChannelKey(
  auctionId: string,
): Promise<string | null> {
  const auction = await prisma.auction.findUnique({
    where: { id: auctionId },
    select: { channelKey: true },
  });
  return auction?.channelKey ?? null;
}

/**
 * Give the auction a new random channel key and return it. Run it in the
 * transaction that removes the access, so no publish after the commit uses
 * the old key.
 */
export async function rotateAuctionChannelKey(
  db: ChannelKeyWriter,
  auctionId: string,
): Promise<string> {
  const { channelKey } = await db.auction.update({
    where: { id: auctionId },
    data: { channelKey: generateChannelKey() },
    select: { channelKey: true },
  });
  return channelKey;
}

/**
 * Publish to the auction's channel under its current key, read at publish
 * time. Does nothing for an auction that no longer exists.
 */
export async function publishToAuction<E extends keyof EventPayloadMap>(
  auctionId: string,
  event: E,
  data: EventPayloadMap[E],
): Promise<void> {
  const channelKey = await getAuctionChannelKey(auctionId);
  if (!channelKey) return;
  await publish(Channels.privateAuction(auctionId, channelKey), event, data);
}

/**
 * Publish to an item's channel under its auction's current key, read at
 * publish time, so a removal that commits after the caller loaded the item
 * never gets one last event on the old channel name. Does nothing, without
 * the read, when realtime is off, and nothing for an auction that no longer
 * exists.
 */
export async function publishToItem<E extends keyof EventPayloadMap>(
  auctionId: string,
  itemId: string,
  event: E,
  data: EventPayloadMap[E],
): Promise<void> {
  if (!isRealtimeEnabled()) return;
  const channelKey = await getAuctionChannelKey(auctionId);
  if (!channelKey) return;
  await publish(Channels.item(itemId, channelKey), event, data);
}

export async function publishBidToItemAndAuction<
  E extends keyof EventPayloadMap,
>(
  auctionId: string,
  itemId: string,
  event: E,
  data: EventPayloadMap[E],
): Promise<void> {
  if (!isRealtimeEnabled()) return;
  const channelKey = await getAuctionChannelKey(auctionId);
  if (!channelKey) return;
  await publishToMany(
    [
      Channels.item(itemId, channelKey),
      Channels.privateAuction(auctionId, channelKey),
    ],
    event,
    data,
  );
}

/**
 * After a rotation commits, send `channels:rotated` to every remaining member
 * of each auction on their own user channel, so their open pages fetch the
 * new key and subscribe again. Runs in the background and never throws;
 * `publishToMany` sends at most 100 channels per request, the limit of
 * Pusher and Sockudo's default.
 */
export function announceChannelRotation(auctionIds: string[]): void {
  const ids = [...new Set(auctionIds)];
  if (ids.length === 0 || !isRealtimeEnabled()) return;

  runInBackground(async () => {
    const members = await prisma.auctionMember.findMany({
      where: { auctionId: { in: ids } },
      select: { auctionId: true, userId: true },
    });
    const usersByAuction = new Map<string, string[]>();
    for (const { auctionId, userId } of members) {
      const users = usersByAuction.get(auctionId) ?? [];
      users.push(userId);
      usersByAuction.set(auctionId, users);
    }
    for (const [auctionId, userIds] of usersByAuction) {
      await publishToMany(
        userIds.map((userId) => Channels.privateUser(userId)),
        Events.CHANNELS_ROTATED,
        { auctionId },
      );
    }
  }, "channels:rotated publish");
}
