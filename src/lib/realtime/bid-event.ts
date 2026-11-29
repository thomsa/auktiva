import { isBidderIdentityHidden } from "@/lib/bidder-visibility";
import type { BidNewEvent } from "./events";

export interface BidNewEventInput {
  itemId: string;
  auctionId: string;
  bidId: string;
  amount: number;
  currencyCode: string;
  normalizedAmount?: number;
  enteredRepresentation?: unknown;
  currencyProfileId?: string;
  bidderId: string;
  bidderName: string | null;
  /** The stored `Bid.isAnonymous` (only true for PER_BID anonymous bids). */
  bidIsAnonymous: boolean;
  /**
   * The auction's `bidderVisibility` (VISIBLE, ANONYMOUS, PER_BID, or the
   * legacy ITEM_CHOICE).
   */
  bidderVisibility: string;
  /** The item's deprecated `AuctionItem.bidderAnonymous` flag. */
  itemBidderAnonymous: boolean;
  timestamp: string;
  highestBid: number;
  newEndDate?: string;
}

/**
 * Build the `bid:new` payload for the shared item channel. Every member on
 * the channel receives the same payload, so a bidder hidden from anyone
 * other than the item owner is sent with no id and no name; viewers who may
 * see more (the owner, the bidder themself) refetch the item API for it.
 */
export function buildBidNewEvent(input: BidNewEventInput): BidNewEvent {
  const base = {
    itemId: input.itemId,
    auctionId: input.auctionId,
    bidId: input.bidId,
    amount: input.amount,
    currencyCode: input.currencyCode,
    normalizedAmount: input.normalizedAmount,
    enteredRepresentation: input.enteredRepresentation,
    currencyProfileId: input.currencyProfileId,
    timestamp: input.timestamp,
    highestBid: input.highestBid,
    newEndDate: input.newEndDate,
  };

  if (
    isBidderIdentityHidden({
      bidderVisibility: input.bidderVisibility,
      bidIsAnonymous: input.bidIsAnonymous,
      itemBidderAnonymous: input.itemBidderAnonymous,
    })
  ) {
    return { ...base, bidderName: null, isAnonymous: true };
  }

  return {
    ...base,
    bidderId: input.bidderId,
    bidderName: input.bidderName,
    isAnonymous: false,
  };
}
