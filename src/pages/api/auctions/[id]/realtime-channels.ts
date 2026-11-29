/**
 * GET /api/auctions/[id]/realtime-channels
 *
 * The auction's current realtime channel key, for members only. An open
 * page calls it after a `channels:rotated` event (or when its channel
 * subscription is refused) and subscribes to the channels under the new
 * key. A user who lost access gets 403, which the page shows as lost access.
 */

import {
  createHandler,
  NotFoundError,
  requireMembership,
  withAuth,
} from "@/lib/api";
import type { ApiHandler } from "@/lib/api";
import { getAuctionChannelKey } from "@/lib/services/realtime-channel.service";

export const getRealtimeChannels: ApiHandler = async (_req, res, ctx) => {
  const channelKey = await getAuctionChannelKey(ctx.params.id);
  if (!channelKey) {
    throw new NotFoundError("Auction not found");
  }

  res.setHeader("Cache-Control", "private, no-store");
  res.status(200).json({ channelKey });
};

export default createHandler({
  GET: [[withAuth, requireMembership], getRealtimeChannels],
});
