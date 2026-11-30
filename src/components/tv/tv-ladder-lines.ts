import type { LadderBid } from "@/lib/ladder-bid";
import type { TvItem } from "./tv-types";

export interface TvLadderProps {
  lines: LadderBid[];
  startingBid: number;
  currencySymbol: string;
  currencyCode: string;
  standing: null;
}

export function toTvLadderLines(lines: readonly LadderBid[]): LadderBid[] {
  return lines.map((line) => (line.isMine ? { ...line, isMine: false } : line));
}

export function toTvLadderProps(item: TvItem): TvLadderProps {
  return {
    lines: toTvLadderLines(item.lastBids),
    startingBid: item.startingBid,
    currencySymbol: item.currency.symbol,
    currencyCode: item.currencyCode,
    standing: null,
  };
}
