/**
 * Pusher/Sockudo channel authorization endpoint
 *
 * Authorizes the private channels Auktiva publishes to:
 * - private-user-{userId}: personal notifications, for that user only
 * - private-auction-{auctionId}-{channelKey}: auction events, for members
 *   only
 * - private-item-{itemId}-{channelKey}: item events (bids, discussions), for
 *   members of the item's auction who can see the item (a draft only for its
 *   creator)
 *
 * The channel key must be the auction's current key; a name with an older
 * key is refused with 403 (see canAccessChannel).
 */

import {
  ApiError,
  BadRequestError,
  createHandler,
  ForbiddenError,
  withAuth,
  withRateLimit,
} from "@/lib/api";
import type { ApiHandler } from "@/lib/api";
import { createLogger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { authenticateChannel, isRealtimeEnabled } from "@/lib/realtime";
import {
  canAccessChannel,
  parseChannelName,
  parsePrivateChannel,
  parseSocketId,
  sanitizeForLog,
} from "@/lib/realtime/channel-auth";

const logger = createLogger("realtime-auth");

/**
 * A page authorizes one request per private channel (user, auction, item),
 * and pusher-js re-authorizes every channel it holds after a reconnect,
 * including channels from pages visited earlier in the session. Several tabs
 * or people behind one address share the limit, so it is set well above a
 * single viewer's burst. A refused request only drops that channel to polling.
 */
const channelAuthRateLimit = withRateLimit({
  points: 240,
  duration: 60,
  keyPrefix: "pusher-channel-auth",
});

const authorizeChannel: ApiHandler = async (req, res, ctx) => {
  if (!isRealtimeEnabled()) {
    throw new ApiError("Realtime is not enabled", 503, "REALTIME_DISABLED");
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const socketId = parseSocketId(body.socket_id);
  const channelName = parseChannelName(body.channel_name);

  if (!socketId || !channelName) {
    throw new BadRequestError("Invalid socket_id or channel_name");
  }

  const channel = parsePrivateChannel(channelName);
  if (!channel) {
    logger.warn(
      { channel: sanitizeForLog(channelName) },
      "Refused an unknown realtime channel type",
    );
    throw new ForbiddenError("Not authorized for this channel");
  }

  const userId = ctx.session!.user.id;
  if (!(await canAccessChannel(prisma, channel, userId))) {
    throw new ForbiddenError("Not authorized for this channel");
  }

  const authResponse = authenticateChannel(socketId, channelName);
  if (!authResponse) {
    throw new ApiError("Failed to authenticate channel", 500, "REALTIME_AUTH");
  }

  res.status(200).json(authResponse);
};

export default createHandler({
  POST: [[channelAuthRateLimit, withAuth], authorizeChannel],
});
