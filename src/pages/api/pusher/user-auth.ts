/**
 * Pusher/Sockudo user authentication endpoint (`pusher:signin`)
 *
 * Signs the socket in as the session's user, so the server can close that
 * user's connections when they lose access to an auction. The user id comes
 * from the session only; anything the client sends besides the socket id is
 * ignored.
 */

import {
  ApiError,
  BadRequestError,
  createHandler,
  withAuth,
  withRateLimit,
} from "@/lib/api";
import type { ApiHandler } from "@/lib/api";
import { authenticateUser, isRealtimeEnabled } from "@/lib/realtime";
import { parseSocketId } from "@/lib/realtime/channel-auth";

/**
 * pusher-js signs in once per connection, and again after each reconnect.
 * The limit leaves room for several tabs and a burst of reconnects from one
 * address.
 */
const userAuthRateLimit = withRateLimit({
  points: 60,
  duration: 60,
  keyPrefix: "pusher-user-auth",
});

const signInUser: ApiHandler = async (req, res, ctx) => {
  if (!isRealtimeEnabled()) {
    throw new ApiError("Realtime is not enabled", 503, "REALTIME_DISABLED");
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const socketId = parseSocketId(body.socket_id);
  if (!socketId) {
    throw new BadRequestError("Invalid socket_id");
  }

  const authResponse = authenticateUser(socketId, ctx.session!.user.id);
  if (!authResponse) {
    throw new ApiError("Failed to authenticate user", 500, "REALTIME_AUTH");
  }

  res.status(200).json(authResponse);
};

export default createHandler({
  POST: [[userAuthRateLimit, withAuth], signInUser],
});
