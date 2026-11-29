/**
 * Input checks and access rules for the realtime auth endpoints.
 *
 * Kept free of Prisma and Next imports so it can be tested with plain data;
 * the endpoints pass in the database client.
 */

import { isItemVisibleTo } from "../services/item-visibility";

/** Pusher socket ids are two unsigned 64-bit integers joined by a dot. */
const SOCKET_ID = /^\d{1,20}\.\d{1,20}$/;

/** Characters and length Pusher allows in a channel name. */
const CHANNEL_NAME = /^[A-Za-z0-9_\-=@,.;]{1,200}$/;

/** The private channels Auktiva publishes to (see `Channels` in events.ts). */
const PRIVATE_CHANNEL = /^private-(user|auction|item)-([A-Za-z0-9_-]{1,64})$/;

const LOG_VALUE_MAX = 100;

export type PrivateChannelKind = "user" | "auction" | "item";

export interface PrivateChannel {
  kind: PrivateChannelKind;
  id: string;
}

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
  const match = PRIVATE_CHANNEL.exec(channelName);
  if (!match) return null;
  return { kind: match[1] as PrivateChannelKind, id: match[2] };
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
      select: { id: true };
    }): Promise<{ id: string } | null>;
  };
  auctionItem: {
    findUnique(args: {
      where: { id: string };
      select: { auctionId: true; isPublished: true; creatorId: true };
    }): Promise<{
      auctionId: string;
      isPublished: boolean;
      creatorId: string;
    } | null>;
  };
}

async function isMember(
  db: ChannelAccessDb,
  auctionId: string,
  userId: string,
): Promise<boolean> {
  const membership = await db.auctionMember.findUnique({
    where: { auctionId_userId: { auctionId, userId } },
    select: { id: true },
  });
  return membership !== null;
}

/**
 * Whether the user may subscribe to the channel.
 *
 * - `private-user-{id}`: only that user.
 * - `private-auction-{id}`: members of the auction.
 * - `private-item-{id}`: members of the item's auction who can see the item,
 *   so a draft is only open to its creator.
 */
export async function canAccessChannel(
  db: ChannelAccessDb,
  channel: PrivateChannel,
  userId: string,
): Promise<boolean> {
  switch (channel.kind) {
    case "user":
      return channel.id === userId;

    case "auction":
      return isMember(db, channel.id, userId);

    case "item": {
      const item = await db.auctionItem.findUnique({
        where: { id: channel.id },
        select: { auctionId: true, isPublished: true, creatorId: true },
      });
      if (!item || !isItemVisibleTo(item, userId)) return false;
      return isMember(db, item.auctionId, userId);
    }
  }
}
