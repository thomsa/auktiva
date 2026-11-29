/**
 * Client-side Pusher/Soketi configuration
 *
 * This module provides the client configuration for connecting to
 * either Soketi (self-hosted) or Pusher Channels (cloud).
 *
 * Note: The actual PusherJS instance is created in the React hook
 * to ensure proper lifecycle management.
 */

import {
  getPublicSoketiEndpoint,
  parseRealtimeDriver,
  type RealtimeDriver,
} from "./config";

export interface ClientRealtimeConfig {
  driver: RealtimeDriver;
  key: string;
  cluster: string;
  wsHost?: string;
  wsPort?: number;
  wssPort?: number;
  forceTLS: boolean;
  enabledTransports: ("ws" | "wss")[];
  disableStats: boolean;
  authEndpoint: string;
  userAuthEndpoint: string;
}

const AUTH_ENDPOINTS = {
  authEndpoint: "/api/pusher/auth",
  userAuthEndpoint: "/api/pusher/user-auth",
} as const;

/**
 * Get client-side Pusher configuration from environment variables
 *
 * These are NEXT_PUBLIC_ prefixed so they're available in the browser
 */
export function getClientConfig(): ClientRealtimeConfig {
  const driver = parseRealtimeDriver(process.env.NEXT_PUBLIC_REALTIME_DRIVER);

  if (driver === "disabled") {
    return {
      driver: "disabled",
      key: "",
      cluster: "",
      forceTLS: false,
      enabledTransports: [],
      disableStats: true,
      ...AUTH_ENDPOINTS,
    };
  }

  if (driver === "soketi") {
    const { host, port, useTLS } = getPublicSoketiEndpoint(
      process.env.NEXT_PUBLIC_SOKETI_HOST,
      process.env.NEXT_PUBLIC_SOKETI_PORT,
      process.env.NEXT_PUBLIC_SOKETI_USE_TLS,
    );

    return {
      driver: "soketi",
      key: process.env.NEXT_PUBLIC_SOKETI_APP_KEY || "",
      cluster: "default",
      wsHost: host,
      wsPort: useTLS ? undefined : port,
      wssPort: useTLS ? port : undefined,
      forceTLS: useTLS,
      // Only pusher-js's "ws" transport: it connects to wss://host:wssPort
      // when forceTLS is true and to ws://host:wsPort otherwise. Its "wss"
      // transport is a TLS fallback tried only without forceTLS, and with no
      // wssPort it would dial wss://host:443, which is not this server and
      // which the CSP's connect-src blocks.
      enabledTransports: ["ws"],
      disableStats: true,
      ...AUTH_ENDPOINTS,
    };
  }

  // Pusher Channels
  return {
    driver: "pusher",
    key: process.env.NEXT_PUBLIC_PUSHER_KEY || "",
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "eu",
    forceTLS: true,
    enabledTransports: ["ws", "wss"],
    disableStats: true,
    ...AUTH_ENDPOINTS,
  };
}

/**
 * Check if realtime is enabled on the client
 */
export function isClientRealtimeEnabled(): boolean {
  const config = getClientConfig();
  return config.driver !== "disabled" && !!config.key;
}

/**
 * Waits before each reconnect after the server closed the connection with a
 * code pusher-js does not retry (4000-4099, such as 4009 when the app ends a
 * user's connections). After the last one the client stays on polling until
 * the page is reloaded.
 */
export const REALTIME_RECONNECT_DELAYS_MS = [1000, 2000, 5000, 10000, 30000];

/** A connection that lasted this long resets the reconnect attempts. */
export const REALTIME_STABLE_CONNECTION_MS = 60_000;

export interface ReconnectPolicy {
  /** Call when the connection reaches "connected". */
  connected(): void;
  /**
   * Call when the connection reaches "disconnected". Returns the delay before
   * the next attempt, or null when the attempts are used up.
   */
  disconnected(): number | null;
}

/**
 * Bounded reconnects after the server refuses or ends a connection. The
 * attempts reset only after a connection stays up, so a server that accepts
 * and then closes every connection cannot keep the client looping.
 */
export function createReconnectPolicy({
  delays = REALTIME_RECONNECT_DELAYS_MS,
  stableMs = REALTIME_STABLE_CONNECTION_MS,
  now = Date.now,
}: {
  delays?: readonly number[];
  stableMs?: number;
  now?: () => number;
} = {}): ReconnectPolicy {
  let attempts = 0;
  let connectedAt: number | null = null;

  return {
    connected() {
      connectedAt = now();
    },
    disconnected() {
      if (connectedAt !== null && now() - connectedAt >= stableMs) {
        attempts = 0;
      }
      connectedAt = null;

      if (attempts >= delays.length) return null;
      return delays[attempts++];
    },
  };
}
