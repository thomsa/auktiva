/**
 * The auction page's state that belongs to one auction: whether the viewer
 * lost access to it, and the last name the page knew for it.
 *
 * The Pages Router keeps the page mounted on a client-side move to another
 * auction (/auctions/A to /auctions/B, for example from a notification), so
 * the page starts a fresh state whenever the auction id changes. Every
 * function returns the same object when nothing changes, so the page can
 * tell by identity whether to store a new state.
 */
export interface AuctionPageState {
  auctionId: string;
  /** The details API answered 403 for this auction. */
  accessLost: boolean;
  /**
   * The auction's name, for the access-lost card. Members get no name from
   * the server, and SWR drops its data once access is lost and its key
   * becomes null, so the name is kept here.
   */
  knownName: string | null;
}

/** The SWR key of the auction's details request. */
export function auctionDetailsKey(auctionId: string): string {
  return `/api/auctions/${auctionId}/details`;
}

export function freshAuctionPageState(
  auctionId: string,
  auctionName: string | null,
): AuctionPageState {
  return { auctionId, accessLost: false, knownName: auctionName };
}

/**
 * The state for the auction the page shows now: the stored one, or a fresh
 * one after a move to another auction.
 */
export function currentAuctionPageState(
  stored: AuctionPageState,
  auctionId: string,
  auctionName: string | null,
): AuctionPageState {
  return stored.auctionId === auctionId
    ? stored
    : freshAuctionPageState(auctionId, auctionName);
}

/**
 * After a 403 from the request with this SWR key: access is lost when the
 * key is this auction's details request. A late answer for another auction
 * changes nothing.
 */
export function withAccessLost(
  state: AuctionPageState,
  requestKey: unknown,
): AuctionPageState {
  if (state.accessLost || requestKey !== auctionDetailsKey(state.auctionId)) {
    return state;
  }
  return { ...state, accessLost: true };
}

/** Remember the name from the latest details of this auction. */
export function withKnownName(
  state: AuctionPageState,
  auction: { id: string; name: string } | undefined,
): AuctionPageState {
  if (
    !auction?.name ||
    auction.id !== state.auctionId ||
    auction.name === state.knownName
  ) {
    return state;
  }
  return { ...state, knownName: auction.name };
}
