import { formatAuctionAmount } from "@/lib/currency-display";

export interface CurrencyTotal {
  code: string;
  symbol: string;
  total: number;
}

export interface BidStats {
  totalBids: number;
  currencyTotals: CurrencyTotal[];
  itemsBidOn: number;
  currentlyWinning: number;
}

export type DashboardTally = BidStats;

interface DashboardTallyInput {
  bidStats: BidStats | null | undefined;
  bidItems: readonly { id: string }[];
}

function sortByAmountDescending(currencyTotals: readonly CurrencyTotal[]) {
  return [...currencyTotals].sort((a, b) => b.total - a.total);
}

export function buildDashboardTally({
  bidStats,
  bidItems,
}: DashboardTallyInput): DashboardTally {
  if (!bidStats) {
    return {
      totalBids: 0,
      currencyTotals: [],
      itemsBidOn: bidItems.length,
      currentlyWinning: 0,
    };
  }

  return {
    totalBids: bidStats.totalBids,
    currencyTotals: sortByAmountDescending(bidStats.currencyTotals),
    itemsBidOn: bidStats.itemsBidOn,
    currentlyWinning: bidStats.currentlyWinning,
  };
}

export function formatDashboardAmount(amount: number, symbol: string) {
  return formatAuctionAmount(amount, {
    symbol,
    fractionMode: Number.isInteger(amount) ? "INTEGER_ONLY" : "DECIMAL",
  });
}
