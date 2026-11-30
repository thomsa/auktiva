import type { TvItem } from "./tv-types";

export type TvTotalsSource = Pick<
  TvItem,
  "isPublished" | "currentBid" | "currencyCode" | "currency" | "_count"
>;

export interface TopBidTotal {
  currencyCode: string;
  currencySymbol: string;
  total: number;
}

export interface TvBidCounts {
  bids: number;
  lotsWithBids: number;
  lots: number;
}

function hasTopBid(item: TvTotalsSource): item is TvTotalsSource & {
  currentBid: number;
} {
  return item.isPublished && item._count.bids > 0 && item.currentBid !== null;
}

export function topBidTotals(items: readonly TvTotalsSource[]): TopBidTotal[] {
  const totals = new Map<string, TopBidTotal>();
  for (const item of items.filter(hasTopBid)) {
    const entry = totals.get(item.currencyCode) ?? {
      currencyCode: item.currencyCode,
      currencySymbol: item.currency.symbol,
      total: 0,
    };
    totals.set(item.currencyCode, {
      ...entry,
      total: entry.total + item.currentBid,
    });
  }
  return [...totals.values()].sort(
    (a, b) => b.total - a.total || a.currencyCode.localeCompare(b.currencyCode),
  );
}

export function tvBidCounts(items: readonly TvTotalsSource[]): TvBidCounts {
  const published = items.filter((item) => item.isPublished);
  return {
    bids: published.reduce(
      (sum, item) => sum + Math.max(0, item._count.bids),
      0,
    ),
    lotsWithBids: published.filter((item) => item._count.bids > 0).length,
    lots: published.length,
  };
}
