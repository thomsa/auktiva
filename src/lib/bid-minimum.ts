export interface MinimumNextBidItem {
  startingBid: number;
  minBidIncrement: number;
  currentBid: number | null;
}

export function getMinimumNextBid(item: MinimumNextBidItem): number {
  return item.currentBid
    ? item.currentBid + item.minBidIncrement
    : item.startingBid;
}

const FLOAT_NOISE_DIGITS = 9;

export function formatMinimumInput(minimum: number, decimals: number): string {
  const factor = 10 ** decimals;
  const cleaned = Number((minimum * factor).toFixed(FLOAT_NOISE_DIGITS));
  return String(Math.ceil(cleaned) / factor);
}
