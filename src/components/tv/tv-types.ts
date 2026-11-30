import type { CurrencyDisplayProfile } from "@/lib/currency-display";
import type { LadderBid } from "@/lib/ladder-bid";

export interface TvItem {
  id: string;
  name: string;
  currencyCode: string;
  startingBid: number;
  currentBid: number | null;
  isPublished: boolean;
  thumbnailUrl: string | null;
  currency: { symbol: string };
  _count: { bids: number };
  lotNumber: number | null;
  lastBidAt: string | null;
  lastBids: LadderBid[];
}

export type ResolveCurrencyProfile = (
  currencyProfileId: string,
) => CurrencyDisplayProfile | null | undefined;

export interface TvGridProps {
  lots: readonly TvItem[];
  newBidItemId: string | null;
  resolveCurrencyProfile?: ResolveCurrencyProfile;
}
