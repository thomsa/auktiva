/**
 * The current channel key of an auction on an open page, kept up to date
 * through key rotations, and whether the viewer lost access to the auction.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchAuctionChannelKey } from "@/lib/realtime/channel-key-client";
import { Events } from "@/lib/realtime/events";
import type { ChannelName, ChannelsRotatedEvent } from "@/lib/realtime/events";
import {
  releaseKeyedChannels,
  useChannelRefusals,
  useEvent,
  usePrivateUserChannel,
} from "./usePusher";

interface KeyState {
  auctionId: string;
  initialKey: string;
  channelKey: string;
  accessLost: boolean;
}

export interface AuctionChannelKey {
  /** The key to subscribe under; null once access is lost. */
  channelKey: string | null;
  /** The viewer is no longer a member of the auction. */
  accessLost: boolean;
  /** Record that a request for the auction's data was refused with 403. */
  markAccessLost: () => void;
}

function freshState(auctionId: string, initialKey: string): KeyState {
  return { auctionId, initialKey, channelKey: initialKey, accessLost: false };
}

/**
 * @param auctionId - The auction the page shows
 * @param initialKey - The key from the page's server-side props
 * @param watchedChannel - Builds the name of the channel the page subscribes
 *   to under a key. When the app refuses that channel (403), the page holds
 *   an old key or lost access, so the current key is fetched.
 *
 * The key is fetched again when a `channels:rotated` event for the auction
 * arrives on the viewer's own channel. A new key moves the page to the new
 * channel names and unsubscribes the old ones; a 403 from the key endpoint
 * marks the access as lost.
 */
export function useAuctionChannelKey(
  auctionId: string,
  initialKey: string,
  watchedChannel?: (channelKey: string) => ChannelName,
): AuctionChannelKey {
  const [stored, setState] = useState(() => freshState(auctionId, initialKey));
  let state = stored;
  if (stored.auctionId !== auctionId || stored.initialKey !== initialKey) {
    // A client-side navigation brought fresh page props.
    state = freshState(auctionId, initialKey);
    setState(state);
  }

  const inFlight = useRef<{ auctionId: string; done: Promise<void> } | null>(
    null,
  );
  const refresh = useCallback(() => {
    if (inFlight.current?.auctionId === auctionId) {
      return inFlight.current.done;
    }
    const done = fetchAuctionChannelKey(auctionId).then((result) => {
      if (inFlight.current?.done === done) inFlight.current = null;
      if (result.kind === "unavailable") return;
      setState((current) => {
        if (current.auctionId !== auctionId || current.accessLost) {
          return current;
        }
        if (result.kind === "access-lost") {
          return { ...current, accessLost: true };
        }
        return result.channelKey === current.channelKey
          ? current
          : { ...current, channelKey: result.channelKey };
      });
    });
    inFlight.current = { auctionId, done };
    return done;
  }, [auctionId]);

  const markAccessLost = useCallback(() => {
    setState((current) =>
      current.auctionId === auctionId && !current.accessLost
        ? { ...current, accessLost: true }
        : current,
    );
  }, [auctionId]);

  // A rotation of this auction's key: fetch the new one.
  const userChannel = usePrivateUserChannel();
  const handleRotated = useCallback(
    (event: ChannelsRotatedEvent) => {
      if (event.auctionId === auctionId) void refresh();
    },
    [auctionId, refresh],
  );
  useEvent(userChannel, Events.CHANNELS_ROTATED, handleRotated);

  // The app refused the page's channel: the key is old or access is gone.
  const channelKey = state.accessLost ? null : state.channelKey;
  const refusals = useChannelRefusals(
    channelKey && watchedChannel ? watchedChannel(channelKey) : null,
  );
  useEffect(() => {
    if (refusals > 0) void refresh();
  }, [refresh, refusals]);

  // Leave the channels of a replaced key, or of an auction the viewer lost.
  const heldKey = useRef<string | null>(channelKey);
  useEffect(() => {
    if (heldKey.current && heldKey.current !== channelKey) {
      releaseKeyedChannels(heldKey.current);
    }
    heldKey.current = channelKey;
  }, [channelKey]);

  return { channelKey, accessLost: state.accessLost, markAccessLost };
}
