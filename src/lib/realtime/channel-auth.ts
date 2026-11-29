/**
 * Input checks and access rules for the realtime auth endpoints.
 *
 * Kept free of Prisma and Next imports so it can be tested with plain data;
 * the endpoints pass in the database client.
 */

import { isItemVisibleTo } from "../services/item-visibility";
import { channelKeysMatch } from "./channel-key";

/** Pusher socket ids are two unsigned 64-bit integers joined by a dot. */
const SOCKET_ID = /^\d{1,20}\.\d{1,20}$/;

/** Characters and length Pusher allows in a channel name. */
const CHANNEL_NAME = /^[A-Za-z0-9_\-=@,.;]{1,200}$/;

/**
 * The private channels Auktiva publishes to (see `Channels` in events.ts):
 * `private-user-{id}`, and `private-auction-{id}-{key}` and
 * `private-item-{id}-{key}`, where the key is the auction's channel key.
 *
 * The key has a fixed length (CHANNEL_KEY_PATTERN in events.ts) and ends the
 * name, so the id is everything between the prefix and the dash 33
 * characters from the end. That split is the only one, even for an id that
 * contains dashes.
 */
const USER_CHANNEL = /^private-user-([A-Za-z0-9_-]{1,64})$/;
const KEYED_CHANNEL =
  /^private-(auction|item)-([A-Za-z0-9_-]{1,64})-([A-Za-z0-9_-]{32})$/;

const LOG_VALUE_MAX = 100;

export type PrivateChannelKind = "user" | "auction" | "item";

export type PrivateChannel =
  | { kind: "user"; id: string }
  | { kind: "auction" | "item"; id: string; channelKey: string };

/** The socket id when it is a string in Pusher's format, else null. */
export function parseSocketId(value: unknown): string | null {
  return typeof value === "string" && SOCKET_ID.test(value) ? value : null;
}

/** The channel name when it is a string Pusher would accept, else null. */
export function parseChannelName(value: unknown): string | null {
  return typeof value === "string" && CHANNEL_NAME.test(value) ? value : null;
}

/** The kind and id of one of Auktiva's private channels, else null. */
export function parsePrivateChannel(
  channelName: string,
): PrivateChannel | null {
  const user = USER_CHANNEL.exec(channelName);
  if (user) return { kind: "user", id: user[1] };

  const keyed = KEYED_CHANNEL.exec(channelName);
  if (!keyed) return null;
  return {
    kind: keyed[1] as "auction" | "item",
    id: keyed[2],
    channelKey: keyed[3],
  };
}

/** Control characters and the Unicode line and paragraph separators. */
function isUnsafeLogChar(code: number): boolean {
  return (
    code < 0x20 ||
    (code >= 0x7f && code <= 0x9f) ||
    code === 0x2028 ||
    code === 0x2029
  );
}

/**
 * A client-supplied value made safe for a log line: control characters and
 * line separators become "?", and the result is capped in length.
 */
export function sanitizeForLog(value: unknown): string {
  if (typeof value !== "string") return `<${typeof value}>`;
  const clean = Array.from(value, (char) =>
    isUnsafeLogChar(char.codePointAt(0) ?? 0) ? "?" : char,
  ).join("");
  return clean.length > LOG_VALUE_MAX
    ? `${clean.slice(0, LOG_VALUE_MAX)}... (${clean.length} chars)`
    : clean;
}

/** The Prisma calls the access check needs. */
export interface ChannelAccessDb {
  auctionMember: {
    findUnique(args: {
      where: { auctionId_userId: { auctionId: string; userId: string } };
      select: { auction: { select: { channelKey: true } } };
    }): Promise<{ auction: { channelKey: string } } | null>;
  };
  auctionItem: {
    findUnique(args: {
      where: { id: string };
      select: {
        auctionId: true;
        isPublished: true;
        creatorId: true;
        auction: { select: { channelKey: true } };
      };
    }): Promise<{
      auctionId: string;
      isPublished: boolean;
      creatorId: string;
      auction: { channelKey: string };
    } | null>;
  };
}

/** The auction's current channel key when the user is a member, else null. */
async function memberChannelKey(
  db: ChannelAccessDb,
  auctionId: string,
  userId: string,
): Promise<string | null> {
  const membership = await db.auctionMember.findUnique({
    where: { auctionId_userId: { auctionId, userId } },
    select: { auction: { select: { channelKey: true } } },
  });
  return membership?.auction.channelKey ?? null;
}

/**
 * Whether the user may subscribe to the channel.
 *
 * - `private-user-{id}`: only that user.
 * - `private-auction-{id}-{key}`: members of the auction, with the auction's
 *   current channel key.
 * - `private-item-{id}-{key}`: members of the item's auction who can see the
 *   item (a draft only its creator), with the auction's current channel key.
 *
 * A key from before the last rotation is refused, so a page that missed the
 * rotation fetches the current key before it subscribes again.
 */
export async function canAccessChannel(
  db: ChannelAccessDb,
  channel: PrivateChannel,
  userId: string,
): Promise<boolean> {
  switch (channel.kind) {
    case "user":
      return channel.id === userId;

    case "auction": {
      const currentKey = await memberChannelKey(db, channel.id, userId);
      return (
        currentKey !== null && channelKeysMatch(channel.channelKey, currentKey)
      );
    }

    case "item": {
      const item = await db.auctionItem.findUnique({
        where: { id: channel.id },
        select: {
          auctionId: true,
          isPublished: true,
          creatorId: true,
          auction: { select: { channelKey: true } },
        },
      });
      if (
        !item ||
        !isItemVisibleTo(item, userId) ||
        !channelKeysMatch(channel.channelKey, item.auction.channelKey)
      ) {
        return false;
      }
      return (await memberChannelKey(db, item.auctionId, userId)) !== null;
    }
  }
}
