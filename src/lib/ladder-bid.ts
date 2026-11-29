export const LADDER_LENGTH = 3;

export interface LadderBid {
  id: string;
  amount: number;
  enteredRepresentation: unknown;
  currencyProfileId: string | null;
  createdAt: string;
  bidderName: string | null;
  isAnonymous: boolean;
  isMine: boolean;
}

export interface AuctionItemLadderFields {
  lotNumber: number | null;
  lastBidAt: string | null;
  lastBids: LadderBid[];
}
