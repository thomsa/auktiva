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
