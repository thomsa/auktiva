/**
 * React hook for Pusher/Soketi realtime subscriptions
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useSession } from "next-auth/react";
import PusherJS from "pusher-js";
import type { Channel, Options as PusherOptions } from "pusher-js";
import {
  createReconnectPolicy,
  getClientConfig,
  isClientRealtimeEnabled,
} from "@/lib/realtime/client";
import { Events, Channels } from "@/lib/realtime/events";
import type { EventPayloadMap, ChannelName } from "@/lib/realtime/events";
import { resolveRealtimeSWRConfig } from "@/lib/realtime/fallback";
import { createChannelSubscriptions } from "@/lib/realtime/channel-subscriptions";
import type { RealtimeSWRConfig } from "@/lib/realtime/fallback";

// Debug logging - enabled in development or via localStorage
// Use a function to avoid SSR/hydration issues with localStorage access
function isDebugEnabled(): boolean {
  if (typeof window === "undefined") return false;
  if (process.env.NODE_ENV === "development") return true;
  try {
    return localStorage.getItem("REALTIME_DEBUG") === "true";
  } catch {
    return false;
  }
}

function log(message: string, data?: unknown) {
  if (isDebugEnabled()) {
    console.log(
      `%c[Realtime:Client] ${message}`,
      "color: #9333ea",
      data !== undefined ? data : "",
    );
  }
}

function logError(message: string, error?: unknown) {
  console.error(
    `[Realtime:Client] ${message}`,
    error !== undefined ? error : "",
  );
}

// Singleton Pusher instance
let pusherInstance: PusherJS | null = null;
let connectionFailed = false;
let hasConnected = false;
let reconnectCount = 0;
let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
const reconnectPolicy = createReconnectPolicy();
const realtimeListeners = new Set<() => void>();

function notifyRealtimeListeners() {
  for (const listener of realtimeListeners) listener();
}

/**
 * pusher-js does not reconnect after close codes 4000-4099. The server sends
 * 4009 when it ends a user's connections (for example after they leave an
 * auction), so reconnect a bounded number of times: every channel is then
 * authorized again, and channels the user lost are refused.
 */
function scheduleReconnect() {
  if (reconnectTimer !== undefined || !pusherInstance) return;

  const delay = reconnectPolicy.disconnected();
  if (delay === null) {
    logError("Connection closed by the server. Falling back to polling.");
    return;
  }

  const jitteredDelay = delay + Math.round(Math.random() * delay * 0.2);
  log(`Disconnected by the server. Reconnecting in ${jitteredDelay} ms`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = undefined;
    pusherInstance?.connect();
  }, jitteredDelay);
}

function handleConnectionState({
  previous,
  current,
}: {
  previous: string;
  current: string;
}) {
  log(`Connection state: ${previous} → ${current}`);

  if (current === "connected") {
    if (hasConnected) reconnectCount += 1;
    hasConnected = true;
    reconnectPolicy.connected();
    log("Connected successfully!");
  } else if (current === "disconnected") {
    scheduleReconnect();
  } else if (current === "unavailable") {
    logError("Connection unavailable. Retrying.");
  } else if (current === "failed") {
    connectionFailed = true;
    logError("Connection failed. Falling back to polling.");
  }

  notifyRealtimeListeners();
}

/**
 * Get or create the singleton Pusher client instance
 */
function getPusherClient(): PusherJS | null {
  if (typeof window === "undefined" || connectionFailed) {
    return null;
  }

  if (pusherInstance) {
    return pusherInstance;
  }

  const config = getClientConfig();
  if (config.driver === "disabled" || !config.key) {
    return null;
  }

  log("Initializing Pusher client", {
    driver: config.driver,
    wsHost: config.wsHost,
    wsPort: config.wsPort,
    forceTLS: config.forceTLS,
  });

  try {
    const options: PusherOptions = {
      cluster: config.cluster,
      forceTLS: config.forceTLS,
      enabledTransports: config.enabledTransports,
      disableStats: config.disableStats,
      authEndpoint: config.authEndpoint,
      // Signing in lets the server close this user's sockets when they lose
      // access to an auction.
      userAuthentication: {
        endpoint: config.userAuthEndpoint,
        transport: "ajax",
      },
    };

    // Soketi-specific options
    if (config.driver === "soketi") {
      if (config.wsHost) {
        options.wsHost = config.wsHost;
      }
      if (config.wsPort) {
        options.wsPort = config.wsPort;
      }
      if (config.wssPort) {
        options.wssPort = config.wssPort;
      }
    }

    pusherInstance = new PusherJS(config.key, options);

    const connection = pusherInstance.connection;
    connection.bind("state_change", handleConnectionState);
    connection.bind("error", (error: unknown) => {
      logError("Connection error:", error);
    });
    // Pusher can synchronously report unsupported transports in its constructor.
    handleConnectionState({
      previous: "initialized",
      current: connection.state,
    });

    log("Pusher client created, connecting...");
  } catch (error) {
    logError("Failed to initialize Pusher client:", error);
    return null;
  }

  return connectionFailed ? null : pusherInstance;
}

/**
 * Listen for connection and subscription changes. Only a channel subscription
 * opens the connection, so signed-out visitors, who have no private channels,
 * hold no socket the realtime server would close for not signing in.
 */
function subscribeToRealtime(listener: () => void): () => void {
  realtimeListeners.add(listener);
  return () => {
    realtimeListeners.delete(listener);
  };
}

/**
 * Hook to check if realtime is connected
 */
export function useRealtimeStatus(channel?: Channel | null): {
  isConnected: boolean;
  isEnabled: boolean;
} {
  const isConnected = useSyncExternalStore(
    subscribeToRealtime,
    () =>
      pusherInstance?.connection.state === "connected" &&
      (channel === undefined || channel?.subscribed === true),
    () => false,
  );

  return {
    isConnected,
    isEnabled: isClientRealtimeEnabled(),
  };
}

/** Counts successful connections after the first one in this browser session. */
export function useRealtimeReconnect(): number {
  return useSyncExternalStore(
    subscribeToRealtime,
    () => reconnectCount,
    () => 0,
  );
}

/** Refresh a mounted consumer once when the client reconnects. */
export function useOnRealtimeReconnect(
  channel: Channel | null,
  refresh: () => unknown,
  enabled = true,
) {
  const reconnect = useRealtimeReconnect();
  const { isConnected } = useRealtimeStatus(channel);
  const lastReconnect = useRef(reconnect);

  useEffect(() => {
    if (lastReconnect.current === reconnect || (enabled && !isConnected)) {
      return;
    }
    lastReconnect.current = reconnect;
    if (enabled) void refresh();
  }, [enabled, isConnected, reconnect, refresh]);
}

/**
 * Refresh a mounted consumer once after it moves to a different channel
 * (an auction's channel key rotated) and the new subscription succeeded, so
 * it catches up on events published while it was moving.
 */
export function useOnChannelChange(
  channel: Channel | null,
  refresh: () => unknown,
) {
  const { isConnected } = useRealtimeStatus(channel);
  const name = channel?.name ?? null;
  const lastName = useRef(name);

  useEffect(() => {
    if (!name || !isConnected || lastName.current === name) return;
    const moved = lastName.current !== null;
    lastName.current = name;
    if (moved) void refresh();
  }, [isConnected, name, refresh]);
}

/** Channel authorizations refused with 403, counted per channel name. */
const channelRefusals = new Map<string, number>();

function authErrorStatus(error: unknown): number | undefined {
  return typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
    ? error.status
    : undefined;
}

/**
 * How many times the app refused this channel's authorization (403) since
 * the page subscribed. A refusal means the user lost access or the page
 * holds an old channel key; the consumer then fetches the current key.
 */
export function useChannelRefusals(channelName: ChannelName | null): number {
  return useSyncExternalStore(
    subscribeToRealtime,
    () => (channelName ? (channelRefusals.get(channelName) ?? 0) : 0),
    () => 0,
  );
}

/**
 * Unsubscribe from every auction and item channel under this channel key,
 * after the key rotated or the user lost access to its auction. pusher-js
 * would otherwise keep the channels and authorize them again after each
 * reconnect.
 */
export function releaseKeyedChannels(channelKey: string): void {
  if (!pusherInstance) return;
  const suffix = `-${channelKey}`;
  for (const channel of pusherInstance.allChannels()) {
    const { name } = channel;
    if (
      (name.startsWith("private-auction-") ||
        name.startsWith("private-item-")) &&
      name.endsWith(suffix)
    ) {
      log(`Unsubscribing from channel: ${name}`);
      pusherInstance.unsubscribe(name);
      channelRefusals.delete(name);
    }
  }
  notifyRealtimeListeners();
}

function bindSubscriptionState(channel: Channel, channelName: string): void {
  channel.bind("pusher:subscription_succeeded", () => {
    log(`Subscribed to channel: ${channelName}`);
    channelRefusals.delete(channelName);
    notifyRealtimeListeners();
  });
  channel.bind("pusher:subscription_error", (error: unknown) => {
    logError(`Failed to subscribe to channel: ${channelName}`, error);
    if (authErrorStatus(error) === 403) {
      channelRefusals.set(
        channelName,
        (channelRefusals.get(channelName) ?? 0) + 1,
      );
      notifyRealtimeListeners();
    }
  });
}

function openChannel(channelName: string): void {
  const pusher = pusherInstance;
  if (!pusher || connectionFailed) return;

  const existing = pusher.channel(channelName);
  if (existing && !existing.subscriptionCancelled) return;

  if (existing) {
    log(`Resuming channel: ${channelName}`);
    pusher.subscribe(channelName);
  } else {
    // Every channel is private, so a subscriber is signed in to the app.
    // pusher-js signs in once and again after each reconnect.
    pusher.signin();
    log(`Subscribing to channel: ${channelName}`);
    bindSubscriptionState(pusher.subscribe(channelName), channelName);
  }
  notifyRealtimeListeners();
}

function closeChannel(channelName: string): void {
  if (!pusherInstance?.channel(channelName)) return;
  log(`Unsubscribing from unused channel: ${channelName}`);
  pusherInstance.unsubscribe(channelName);
  channelRefusals.delete(channelName);
  notifyRealtimeListeners();
}

const channelSubscriptions = createChannelSubscriptions({
  open: openChannel,
  close: closeChannel,
  defer: (task) => setTimeout(task, 0),
});

/**
 * Hook to subscribe to a channel and listen for events. The channel is
 * unsubscribed once no mounted consumer holds it any more.
 * @param channelName - Must be created using Channels.item(), Channels.privateUser(), or Channels.privateAuction()
 */
export function useChannel(channelName: ChannelName | null): Channel | null {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!channelName) return () => {};

      const stopListening = subscribeToRealtime(listener);
      const releaseChannel = getPusherClient()
        ? channelSubscriptions.hold(channelName)
        : () => {};
      return () => {
        stopListening();
        releaseChannel();
      };
    },
    [channelName],
  );

  return useSyncExternalStore(
    subscribe,
    () => (channelName ? (pusherInstance?.channel(channelName) ?? null) : null),
    () => null,
  );
}

/**
 * Hook to subscribe to an event on a channel
 */
export function useEvent<E extends keyof EventPayloadMap>(
  channel: Channel | null,
  event: E,
  callback: (data: EventPayloadMap[E]) => void,
): void {
  useEffect(() => {
    if (!channel) {
      return;
    }

    log(`Binding event: ${event} on channel: ${channel.name}`);

    const wrappedCallback = (data: EventPayloadMap[E]) => {
      log(`Received event: ${event}`, data);
      callback(data);
    };

    channel.bind(event, wrappedCallback);

    return () => {
      log(`Unbinding event: ${event} from channel: ${channel.name}`);
      channel.unbind(event, wrappedCallback);
    };
  }, [callback, channel, event]);
}

/**
 * Hook to subscribe to the current user's private channel
 */
export function usePrivateUserChannel(): Channel | null {
  const { data: session } = useSession();
  const userId = session?.user?.id;

  return useChannel(userId ? Channels.privateUser(userId) : null);
}

/**
 * Hook to subscribe to an auction's private channel (for members only).
 * `channelKey` is the auction's current key (see useAuctionChannelKey);
 * without one nothing is subscribed.
 */
export function usePrivateAuctionChannel(
  auctionId: string | null,
  channelKey: string | null,
): Channel | null {
  return useChannel(
    auctionId && channelKey
      ? Channels.privateAuction(auctionId, channelKey)
      : null,
  );
}

/**
 * Hook to subscribe to an item's private channel (for bid updates).
 * `channelKey` is the current key of the item's auction; without one nothing
 * is subscribed.
 */
export function useItemChannel(
  itemId: string | null,
  channelKey: string | null,
): Channel | null {
  return useChannel(
    itemId && channelKey ? Channels.item(itemId, channelKey) : null,
  );
}

/**
 * Hook to subscribe to an auction's private channel
 */
export function useAuctionChannel(
  auctionId: string | null,
  channelKey: string | null,
): Channel | null {
  return usePrivateAuctionChannel(auctionId, channelKey);
}

/**
 * Get the fallback polling interval when realtime is not available
 * Returns 0 if realtime is connected (no polling needed)
 */
export function useFallbackPollingInterval(baseInterval: number): number {
  return useRealtimeSWRConfig(baseInterval).refreshInterval;
}

/**
 * SWR configuration options based on realtime connection status
 * When realtime is connected, disables all automatic revalidation
 * When realtime is disconnected/disabled, enables polling and focus revalidation
 */
export function useRealtimeSWRConfig(
  baseInterval: number,
  channel?: Channel | null,
): RealtimeSWRConfig {
  const { isConnected, isEnabled } = useRealtimeStatus(channel);

  return useMemo(
    () => resolveRealtimeSWRConfig({ isConnected, isEnabled, baseInterval }),
    [isConnected, isEnabled, baseInterval],
  );
}

// Re-export for convenience
export { Events, Channels };
export type { RealtimeSWRConfig };
