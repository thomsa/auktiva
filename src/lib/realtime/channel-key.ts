/**
 * Auction channel keys (server only).
 *
 * An auction's channel key is the random last part of the realtime channel
 * names of the auction and its items. Replacing it moves every member to new
 * channel names, so a socket still subscribed to the old names (for example
 * one that never signed in and so outlives `terminateUserConnections`)
 * receives nothing more.
 */

import { randomBytes, timingSafeEqual } from "node:crypto";

/**
 * A new random channel key: 24 random bytes as base64url, 32 characters
 * from `A-Z`, `a-z`, `0-9`, `_` and `-`. The database default for auctions
 * created by older clients is 32 lowercase hex characters, the same shape.
 */
export function generateChannelKey(): string {
  return randomBytes(24).toString("base64url");
}

/** Whether a client-supplied key is the current key, in constant time. */
export function channelKeysMatch(given: string, current: string): boolean {
  const givenBytes = Buffer.from(given, "utf8");
  const currentBytes = Buffer.from(current, "utf8");
  return (
    givenBytes.length === currentBytes.length &&
    timingSafeEqual(givenBytes, currentBytes)
  );
}
