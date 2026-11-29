import { LADDER_LENGTH, type LadderBid } from "@/lib/ladder-bid";
import type { BidNewEvent, BidOutbidEvent } from "./events";

export interface MergeableAuctionItem {
  id: string;
  currentBid: number | null;
  highestBidderId: string | null;
  userHasBid: boolean;
  endDate: string | null;
  _count: { bids: number };
  lastBidAt: string | null;
  lastBids: LadderBid[];
}

export interface AuctionBidMergeResult<T extends MergeableAuctionItem> {
  items: T[];
  needsRevalidate: boolean;
}

type Standing = Pick<MergeableAuctionItem, "highestBidderId" | "userHasBid">;

function replaceItem<T extends MergeableAuctionItem>(
  items: T[],
  index: number,
  next: T,
): T[] {
  return items.map((item, position) => (position === index ? next : item));
}

function isStaleOrDuplicate(
  item: MergeableAuctionItem,
  event: BidNewEvent,
): boolean {
  const alreadyListed = item.lastBids.some((bid) => bid.id === event.bidId);
  const belowCurrent =
    item.currentBid !== null && event.highestBid < item.currentBid;
  return alreadyListed || belowCurrent;
}

function toLadderBid(event: BidNewEvent, viewerId: string): LadderBid {
  return {
    id: event.bidId,
    amount: event.amount,
    enteredRepresentation: event.enteredRepresentation ?? null,
    currencyProfileId: event.currencyProfileId ?? null,
    createdAt: event.timestamp,
    bidderName: event.bidderName,
    isAnonymous: event.isAnonymous,
    isMine: event.bidderId === viewerId,
  };
}

function resolveStanding(
  item: MergeableAuctionItem,
  event: BidNewEvent,
  viewerId: string,
): { standing: Standing; needsRevalidate: boolean } {
  if (event.bidderId === viewerId) {
    return {
      standing: { highestBidderId: viewerId, userHasBid: true },
      needsRevalidate: false,
    };
  }
  if (event.bidderId === undefined && item.userHasBid) {
    return {
      standing: {
        highestBidderId: item.highestBidderId,
        userHasBid: true,
      },
      needsRevalidate: true,
    };
  }
  return {
    standing: { highestBidderId: null, userHasBid: item.userHasBid },
    needsRevalidate: false,
  };
}

export function applyBidNewEventToAuctionItems<T extends MergeableAuctionItem>(
  items: T[],
  event: BidNewEvent,
  viewerId: string,
): AuctionBidMergeResult<T> {
  const index = items.findIndex((item) => item.id === event.itemId);
  if (index === -1 || isStaleOrDuplicate(items[index], event)) {
    return { items, needsRevalidate: false };
  }

  const item = items[index];
  const { standing, needsRevalidate } = resolveStanding(item, event, viewerId);
  const merged: T = {
    ...item,
    ...standing,
    currentBid: event.highestBid,
    endDate: event.newEndDate ?? item.endDate,
    _count: { ...item._count, bids: item._count.bids + 1 },
    lastBidAt: event.timestamp,
    lastBids: [toLadderBid(event, viewerId), ...item.lastBids].slice(
      0,
      LADDER_LENGTH,
    ),
  };

  return { items: replaceItem(items, index, merged), needsRevalidate };
}

export function applyBidOutbidEventToAuctionItems<
  T extends MergeableAuctionItem,
>(items: T[], event: Pick<BidOutbidEvent, "itemId" | "newHighestBid">): T[] {
  const index = items.findIndex((item) => item.id === event.itemId);
  if (index === -1) return items;

  const item = items[index];
  const currentBid = Math.max(item.currentBid ?? 0, event.newHighestBid);
  const alreadyReflected =
    item.highestBidderId === null &&
    item.userHasBid &&
    item.currentBid === currentBid;
  if (alreadyReflected) return items;

  return replaceItem(items, index, {
    ...item,
    highestBidderId: null,
    userHasBid: true,
    currentBid,
  });
}
