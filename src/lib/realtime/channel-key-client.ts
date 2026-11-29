/**
 * Client side of channel key rotation: asks the app for an auction's current
 * channel key. Kept free of React so it can be tested with a stub fetch.
 */

import { CHANNEL_KEY_PATTERN } from "./events";

export type ChannelKeyResult =
  /** The user is a member; subscribe under this key. */
  | { kind: "key"; channelKey: string }
  /** The user is no longer a member of the auction (403). */
  | { kind: "access-lost" }
  /** Offline, signed out, or another failure: keep the current key. */
  | { kind: "unavailable" };

export function realtimeChannelsUrl(auctionId: string): string {
  return `/api/auctions/${encodeURIComponent(auctionId)}/realtime-channels`;
}

/** Fetch the current channel key of the auction. Never throws. */
export async function fetchAuctionChannelKey(
  auctionId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ChannelKeyResult> {
  try {
    const response = await fetchImpl(realtimeChannelsUrl(auctionId), {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (response.status === 403) return { kind: "access-lost" };
    if (!response.ok) return { kind: "unavailable" };

    const body: unknown = await response.json();
    const channelKey =
      typeof body === "object" && body !== null && "channelKey" in body
        ? body.channelKey
        : undefined;
    return typeof channelKey === "string" &&
      CHANNEL_KEY_PATTERN.test(channelKey)
      ? { kind: "key", channelKey }
      : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
