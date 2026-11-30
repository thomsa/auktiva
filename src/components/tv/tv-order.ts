import type { LadderBid } from "@/lib/ladder-bid";
import type { TvItem } from "./tv-types";

export const TV_LOT_CAPACITY = 9;

export type TvOrderable = Pick<
  TvItem,
  "id" | "isPublished" | "lotNumber" | "lastBidAt"
>;

type TvLatestBidSource = TvOrderable & Pick<TvItem, "lastBids">;

export interface TvLatestBid<T extends TvLatestBidSource> {
  item: T;
  bid: LadderBid;
}

function bidTime(item: TvOrderable): number {
  return item.lastBidAt === null ? Number.NaN : Date.parse(item.lastBidAt);
}

function hasBidTime(item: TvOrderable): boolean {
  return !Number.isNaN(bidTime(item));
}

function lotOrder(item: TvOrderable): number {
  return item.lotNumber ?? Number.POSITIVE_INFINITY;
}

function compareByLot(a: TvOrderable, b: TvOrderable): number {
  return lotOrder(a) - lotOrder(b) || a.id.localeCompare(b.id);
}

function compareByRecentBid(a: TvOrderable, b: TvOrderable): number {
  return bidTime(b) - bidTime(a) || compareByLot(a, b);
}

export function orderTvLots<T extends TvOrderable>(
  items: readonly T[],
  max = TV_LOT_CAPACITY,
): T[] {
  const published = items.filter((item) => item.isPublished);
  const withBids = published.filter(hasBidTime).sort(compareByRecentBid);
  const withoutBids = published
    .filter((item) => !hasBidTime(item))
    .sort(compareByLot);
  return [...withBids, ...withoutBids].slice(0, Math.max(0, max));
}

export function latestBidTime(items: readonly TvOrderable[]): number | null {
  const times = items
    .filter((item) => item.isPublished && hasBidTime(item))
    .map(bidTime);
  return times.length === 0 ? null : Math.max(...times);
}

export function findLatestTvBid<T extends TvLatestBidSource>(
  items: readonly T[],
): TvLatestBid<T> | null {
  const [latest] = orderTvLots(items, 1);
  const bid = latest?.lastBids[0];
  return latest && hasBidTime(latest) && bid ? { item: latest, bid } : null;
}

export function sessionNewBidItemId(
  items: readonly TvOrderable[],
  openedAtLatestBidTime: number | null,
): string | null {
  const [latest] = orderTvLots(items, 1);
  if (!latest || !hasBidTime(latest)) return null;
  const isNewThisSession =
    openedAtLatestBidTime === null || bidTime(latest) > openedAtLatestBidTime;
  return isNewThisSession ? latest.id : null;
}
