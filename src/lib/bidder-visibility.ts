/**
 * Pure bidder-identity rules shared by the bid publisher, the item APIs and
 * the results page. Kept free of Prisma so they can be unit tested without a
 * database.
 */

import type { LadderBid } from "./ladder-bid";

export interface BidderIdentityInput {
  /**
   * The auction's stored `bidderVisibility`: VISIBLE, ANONYMOUS or PER_BID.
   * Auctions created before the mode was introduced held the legacy
   * `ITEM_CHOICE` default; migration
   * 20261129190000_migrate_item_choice_bidder_visibility turns them into
   * ANONYMOUS, and any value that escapes it is still treated as hidden.
   */
  bidderVisibility: string;
  /**
   * The stored `Bid.isAnonymous` (only ever true for PER_BID bids). Pass
   * `true` when the bid is not loaded, so an unknown bid stays hidden.
   */
  bidIsAnonymous: boolean;
  /** The deprecated per-item `AuctionItem.bidderAnonymous` flag. */
  itemBidderAnonymous: boolean;
}

/**
 * Whether a bid's bidder is hidden from a viewer without extra privilege.
 * Callers decide privilege themselves (the item owner everywhere; on the
 * results page also auction admins and the bidder).
 *
 * The bidder is hidden when the item carries the legacy `bidderAnonymous`
 * flag, in ANONYMOUS and legacy ITEM_CHOICE auctions, in any mode this code
 * does not know, and for anonymous bids in a PER_BID auction. Only VISIBLE
 * auctions and named PER_BID bids show the bidder.
 */
export function isBidderIdentityHidden(input: BidderIdentityInput): boolean {
  if (input.itemBidderAnonymous) return true;
  switch (input.bidderVisibility) {
    case "VISIBLE":
      return false;
    case "PER_BID":
      return input.bidIsAnonymous;
    default:
      // ANONYMOUS, the legacy ITEM_CHOICE default, and unknown modes.
      return true;
  }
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

export interface ListedBidderContext {
  isItemOwner: boolean;
  bidderVisibility: string;
  /** The item's deprecated `bidderAnonymous` flag. */
  itemBidderAnonymous: boolean;
}

/**
 * Redact `highestBidderId` in list contexts (auction item lists, the item
 * page sidebar, the dashboard), which do not load the top bid. The id is kept
 * when it is the viewer's own, when the viewer created the item (the owner
 * sees every bidder), or when `isBidderIdentityHidden` shows every bid of the
 * item (a VISIBLE auction without the item flag). Every other case is `null`,
 * PER_BID included, because a list cannot tell whether the top bid was
 * placed anonymously.
 */
export function redactListedHighestBidderId(
  highestBidderId: string | null,
  viewerId: string,
  context: ListedBidderContext,
): string | null {
  if (!highestBidderId) return null;
  if (highestBidderId === viewerId) return highestBidderId;
  if (context.isItemOwner) return highestBidderId;
  const hidden = isBidderIdentityHidden({
    bidderVisibility: context.bidderVisibility,
    // The top bid is not loaded here, so treat it as possibly anonymous.
    bidIsAnonymous: true,
    itemBidderAnonymous: context.itemBidderAnonymous,
  });
  return hidden ? null : highestBidderId;
}

/**
 * Redact the bidder ids a raw `AuctionItem` row carries (`highestBidderId`
 * and the recorded winner `winnerNotifiedUserId`) with the list rule above,
 * leaving every other field as it is.
 */
export function redactListedItemBidderIds<
  T extends {
    creatorId: string;
    bidderAnonymous: boolean;
    highestBidderId: string | null;
    winnerNotifiedUserId: string | null;
  },
>(item: T, viewerId: string, bidderVisibility: string): T {
  const context: ListedBidderContext = {
    isItemOwner: item.creatorId === viewerId,
    bidderVisibility,
    itemBidderAnonymous: item.bidderAnonymous,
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

export interface MemberViewBidSource {
  id: string;
  amount: number;
  enteredRepresentation: unknown;
  currencyProfileId: string | null;
  createdAt: Date | string;
  isAnonymous: boolean;
  userId: string | null;
  user: { name: string | null } | null;
}

export interface MemberViewBidContext {
  bidderVisibility: string;
  itemBidderAnonymous: boolean;
}

export function toMemberViewBid(
  bid: MemberViewBidSource,
  context: MemberViewBidContext,
  viewerId: string,
): LadderBid {
  const hidden = isBidderIdentityHidden({
    bidderVisibility: context.bidderVisibility,
    bidIsAnonymous: bid.isAnonymous,
    itemBidderAnonymous: context.itemBidderAnonymous,
  });
  return {
    id: bid.id,
    amount: bid.amount,
    enteredRepresentation: bid.enteredRepresentation ?? null,
    currencyProfileId: bid.currencyProfileId,
    createdAt: new Date(bid.createdAt).toISOString(),
    bidderName: hidden ? null : (bid.user?.name ?? null),
    isAnonymous: hidden,
    isMine: bid.userId === viewerId,
  };
}
