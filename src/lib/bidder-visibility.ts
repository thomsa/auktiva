/**
 * Pure bidder-identity rules shared by the bid publisher and the item APIs.
 * Kept free of Prisma so they can be unit tested without a database.
 */

/**
 * Whether a bid's bidder must stay hidden from members other than the item
 * owner: every bid in an ANONYMOUS auction, and bids placed anonymously in a
 * PER_BID auction. `Bid.isAnonymous` is only ever stored for PER_BID bids.
 * Any other mode follows the per-bid flag, like the item API's bid list.
 */
export function isBidderIdentityHidden(
  bidderVisibility: string,
  bidIsAnonymous: boolean,
): boolean {
  if (bidderVisibility === "VISIBLE") return false;
  if (bidderVisibility === "ANONYMOUS") return true;
  return bidIsAnonymous;
}

/**
 * Redact an item's `highestBidderId` so it reveals no more than the bid list
 * the same viewer receives. The id is kept when it is the viewer's own, or
 * when the viewer's (already visibility-filtered) top bid shows that same
 * user; otherwise it is `null`, which every client reads as "not you".
 *
 * Compute anything that depends on the real highest bidder (such as
 * `isHighestBidder` or the winner) from the raw value before redacting.
 */
export function redactHighestBidderId(
  highestBidderId: string | null,
  viewerId: string,
  displayedBids: readonly { user: { id: string } | null }[],
): string | null {
  if (!highestBidderId) return null;
  if (highestBidderId === viewerId) return highestBidderId;
  if (displayedBids[0]?.user?.id === highestBidderId) return highestBidderId;
  return null;
}

/**
 * Redact `highestBidderId` in list contexts (auction item lists, the item
 * page sidebar, the dashboard), which do not load the top bid. The id is kept
 * when it is the viewer's own, when the viewer created the item (the owner
 * sees every bidder), or in a VISIBLE auction. Every other case is `null`,
 * PER_BID included, because a list cannot tell whether the top bid was
 * placed anonymously.
 */
export function redactListedHighestBidderId(
  highestBidderId: string | null,
  viewerId: string,
  context: { isItemOwner: boolean; bidderVisibility: string },
): string | null {
  if (!highestBidderId) return null;
  if (highestBidderId === viewerId) return highestBidderId;
  if (context.isItemOwner) return highestBidderId;
  if (context.bidderVisibility === "VISIBLE") return highestBidderId;
  return null;
}

/**
 * Redact the bidder ids a raw `AuctionItem` row carries (`highestBidderId`
 * and the recorded winner `winnerNotifiedUserId`) with the list rule above,
 * leaving every other field as it is.
 */
export function redactListedItemBidderIds<
  T extends {
    creatorId: string;
    highestBidderId: string | null;
    winnerNotifiedUserId: string | null;
  },
>(item: T, viewerId: string, bidderVisibility: string): T {
  const context = {
    isItemOwner: item.creatorId === viewerId,
    bidderVisibility,
  };
  return {
    ...item,
    highestBidderId: redactListedHighestBidderId(
      item.highestBidderId,
      viewerId,
      context,
    ),
    winnerNotifiedUserId: redactListedHighestBidderId(
      item.winnerNotifiedUserId,
      viewerId,
      context,
    ),
  };
}
