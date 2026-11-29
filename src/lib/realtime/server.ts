/**
 * Server-side Pusher/Soketi client
 *
 * This module provides a unified interface for publishing events
 * to either Soketi (self-hosted) or Pusher Channels (cloud).
 */

import { Agent as HttpAgent } from "node:http";
import { Agent as HttpsAgent } from "node:https";
import Pusher from "pusher";
import { createLogger } from "../logger";
import {
  DEFAULT_SOKETI_PORT,
  getRealtimeConfig,
  isRealtimeEnabled,
  REALTIME_PUBLISH_TIMEOUT_MS,
} from "./config";
import type { EventPayloadMap, ChannelName } from "./events";
import { Events } from "./events";

const logger = createLogger("realtime");
const REQUEST_TIMEOUT_MESSAGE = `Request timed out after ${REALTIME_PUBLISH_TIMEOUT_MS} ms`;

/** User ids Pusher accepts in user authentication and the users API. */
const PUSHER_USER_ID = /^[A-Za-z0-9_\-=@,.;]{1,200}$/;

// Debug logging - enabled via REALTIME_DEBUG=true
const DEBUG =
  process.env.REALTIME_DEBUG === "true" ||
  process.env.NODE_ENV === "development";

function log(message: string, data?: unknown) {
  if (DEBUG) {
    console.log(`[Realtime:Server] ${message}`, data !== undefined ? data : "");
  }
}

function logRequestError(message: string, error: unknown) {
  // SDK errors can include signed URLs or arbitrary provider response bodies.
  const status =
    typeof error === "object" &&
    error &&
    "status" in error &&
    typeof error.status === "number"
      ? error.status
      : undefined;

  if (status === 429) {
    logger.error(
      { status },
      `${message}. Realtime provider rate limit exceeded.`,
    );
  } else if (status !== undefined) {
    logger.error({ status }, message);
  } else if (
    error instanceof Error &&
    error.message === REQUEST_TIMEOUT_MESSAGE
  ) {
    logger.error(`${message}. ${REQUEST_TIMEOUT_MESSAGE}.`);
  } else {
    logger.error(`${message}. Realtime request failed.`);
  }
}

let channelSigner: Pusher | null = null;
let connectionError: string | null = null;

function getPusherOptions(): Pusher.Options | null {
  const config = getRealtimeConfig();
  if (config.driver === "disabled" || !config.key || !config.secret) {
    return null;
  }

  const baseOptions = {
    appId: config.appId,
    key: config.key,
    secret: config.secret,
    useTLS: config.useTLS,
    timeout: REALTIME_PUBLISH_TIMEOUT_MS,
  };
  return config.driver === "soketi"
    ? {
        ...baseOptions,
        host: config.host || "127.0.0.1",
        port: String(config.port ?? DEFAULT_SOKETI_PORT),
      }
    : { ...baseOptions, cluster: config.cluster };
}

function createPusher(options: Pusher.Options): Pusher {
  try {
    const pusher = new Pusher(options);
    connectionError = null;
    return pusher;
  } catch {
    connectionError = "Failed to initialize Pusher client";
    throw new Error(connectionError);
  }
}

/** An error the provider reported in a response body sent with HTTP 200. */
class ProviderBodyError extends Error {
  constructor(readonly status: number) {
    super(`Realtime provider answered with error code ${status}`);
  }
}

/**
 * Soketi 1.6.1 writes its CORS headers before checking the request signature,
 * so a rejected request still arrives as HTTP 200, with `{ error, code: 401 }`
 * in the body. Treat such a body as the error it reports.
 */
async function assertNoErrorBody(response: unknown): Promise<void> {
  if (
    typeof response !== "object" ||
    response === null ||
    !("text" in response) ||
    typeof response.text !== "function"
  ) {
    return;
  }

  let code: unknown;
  try {
    const body: unknown = JSON.parse(await response.text());
    code =
      typeof body === "object" && body !== null && "code" in body
        ? body.code
        : undefined;
  } catch {
    return;
  }

  if (typeof code === "number" && code >= 400) {
    throw new ProviderBodyError(code);
  }
}

/**
 * Run one REST call against the realtime provider within the publish timeout.
 */
async function withRequestDeadline<T>(
  options: Pusher.Options,
  request: (pusher: Pusher) => Promise<T>,
): Promise<T> {
  // The SDK clears its timeout at response headers, before reading error bodies.
  // Give each request its own agent so cancellation only closes its sockets.
  const agent = options.useTLS ? new HttpsAgent() : new HttpAgent();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timeout = setTimeout(
      () => reject(new Error(REQUEST_TIMEOUT_MESSAGE)),
      REALTIME_PUBLISH_TIMEOUT_MS,
    );
  });
  try {
    const pusher = createPusher({ ...options, agent });
    return await Promise.race([
      deadline,
      request(pusher).then(async (response) => {
        await assertNoErrorBody(response);
        return response;
      }),
    ]);
  } finally {
    clearTimeout(timeout);
    agent.destroy();
  }
}

async function trigger<E extends keyof EventPayloadMap>(
  options: Pusher.Options,
  channels: ChannelName | ChannelName[],
  event: E,
  data: EventPayloadMap[E],
): Promise<void> {
  await withRequestDeadline(options, (pusher) =>
    pusher.trigger(channels, event, data),
  );
}

/**
 * Publish an event to a channel
 *
 * @param channel - Channel name (use Channels helper)
 * @param event - Event name (use Events constant)
 * @param data - Event payload
 * @returns Promise that resolves when the event is published
 */
export async function publish<E extends keyof EventPayloadMap>(
  channel: ChannelName,
  event: E,
  data: EventPayloadMap[E],
): Promise<void> {
  const options = getPusherOptions();

  if (!options) {
    // Silently skip if realtime is not configured
    log(`Skipping publish (no client): ${event} → ${channel}`);
    return;
  }

  log(`Publishing: ${event} → ${channel}`, data);

  try {
    await trigger(options, channel, event, data);
    log(`Published successfully: ${event} → ${channel}`);
  } catch (error) {
    // Log error but don't throw - realtime failures shouldn't break the app
    logRequestError(`Failed to publish ${event} to ${channel}`, error);
  }
}

/**
 * Publish to multiple channels at once
 */
export async function publishToMany<E extends keyof EventPayloadMap>(
  channels: ChannelName[],
  event: E,
  data: EventPayloadMap[E],
): Promise<void> {
  const options = getPusherOptions();

  if (!options || channels.length === 0) {
    log(`Skipping publishToMany (no client or empty channels): ${event}`);
    return;
  }

  log(`Publishing to ${channels.length} channels: ${event}`, { channels });

  try {
    // Pusher allows up to 100 channels per trigger
    const batchSize = 100;
    for (let i = 0; i < channels.length; i += batchSize) {
      const batch = channels.slice(i, i + batchSize);
      await trigger(options, batch, event, data);
    }
    log(`Published successfully to ${channels.length} channels: ${event}`);
  } catch (error) {
    logRequestError(`Failed to publish event ${event}`, error);
  }
}

/**
 * Authenticate a user for a private channel
 *
 * @param socketId - Socket ID from the client
 * @param channel - Channel name (must start with 'private-')
 * @returns Authentication response or null if not authorized
 */
export function authenticateChannel(
  socketId: string,
  channel: string,
): Pusher.AuthResponse | null {
  const options = getPusherOptions();

  if (!options) {
    return null;
  }

  try {
    channelSigner ??= createPusher(options);
    return channelSigner.authorizeChannel(socketId, channel);
  } catch {
    logger.error("Channel authentication failed");
    return null;
  }
}

/**
 * Sign a Pusher user authentication (`pusher:signin`) for a socket.
 *
 * Only the user id goes into the signed user data, so the realtime server
 * never receives the user's name or e-mail.
 *
 * @returns The `{ auth, user_data }` response, or null when realtime is not
 * configured or the inputs are rejected.
 */
export function authenticateUser(
  socketId: string,
  userId: string,
): Pusher.UserAuthResponse | null {
  const options = getPusherOptions();

  if (!options || !PUSHER_USER_ID.test(userId)) {
    return null;
  }

  try {
    channelSigner ??= createPusher(options);
    return channelSigner.authenticateUser(socketId, { id: userId });
  } catch {
    logger.error("User authentication failed");
    return null;
  }
}

/**
 * Close every realtime connection a signed-in user holds, so the next
 * subscriptions go through channel authorization again.
 *
 * Bounded by the publish timeout. It never throws, and it does nothing when
 * realtime is not configured.
 */
export async function terminateUserConnections(userId: string): Promise<void> {
  const options = getPusherOptions();

  if (!options) {
    log("Skipping terminateUserConnections (no client)");
    return;
  }

  if (!PUSHER_USER_ID.test(userId)) {
    logger.warn(
      "Skipping realtime connection termination for an invalid user id",
    );
    return;
  }

  try {
    await withRequestDeadline(options, (pusher) =>
      pusher.terminateUserConnections(userId),
    );
    log(`Terminated realtime connections for user ${userId}`);
  } catch (error) {
    logRequestError(
      `Failed to terminate realtime connections for user ${userId}`,
      error,
    );
  }
}

/**
 * Get the current connection status
 */
export function getConnectionStatus(): {
  enabled: boolean;
  driver: string;
  error: string | null;
} {
  const config = getRealtimeConfig();
  return {
    enabled: isRealtimeEnabled(),
    driver: config.driver,
    error: connectionError,
  };
}

// Re-export events for convenience
export { Events };
