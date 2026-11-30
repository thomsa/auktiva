import type { CurrencyDisplayProfile } from "@/lib/currency-display";
import type { LadderBid } from "@/lib/ladder-bid";

export interface ItemHistoryCurrencyProfile extends CurrencyDisplayProfile {
  id: string;
}

export interface ItemHistoryBid {
  id: string;
  amount: number;
  enteredRepresentation: unknown;
  currencyProfile: ItemHistoryCurrencyProfile | null;
  createdAt: string;
  isAnonymous: boolean;
  user: { id: string; name: string | null } | null;
}

function newestFirst(a: ItemHistoryBid, b: ItemHistoryBid) {
  const byTime = Date.parse(b.createdAt) - Date.parse(a.createdAt);
  return byTime !== 0 ? byTime : b.amount - a.amount;
}

function toHistoryLine(bid: ItemHistoryBid, viewerId: string): LadderBid {
  return {
    id: bid.id,
    amount: bid.amount,
    enteredRepresentation: bid.enteredRepresentation,
    currencyProfileId: bid.currencyProfile?.id ?? null,
    createdAt: bid.createdAt,
    bidderName: bid.user?.name ?? null,
    isAnonymous: bid.isAnonymous,
    isMine: bid.user?.id === viewerId,
  };
}

export function toHistoryLines(
  bids: readonly ItemHistoryBid[],
  viewerId: string,
): LadderBid[] {
  return [...bids].sort(newestFirst).map((bid) => toHistoryLine(bid, viewerId));
}

export function collectCurrencyProfiles(
  bids: readonly ItemHistoryBid[],
): Map<string, ItemHistoryCurrencyProfile> {
  const profiles = new Map<string, ItemHistoryCurrencyProfile>();
  for (const { currencyProfile } of bids) {
    if (currencyProfile) profiles.set(currencyProfile.id, currencyProfile);
  }
  return profiles;
}

export function bidderInitial(bidderName: string | null): string | null {
  const first = bidderName?.trim().charAt(0);
  return first ? first.toLocaleUpperCase() : null;
}
