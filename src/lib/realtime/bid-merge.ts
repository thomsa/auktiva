import type { BidNewEvent } from "./events";

/**
 * Pure helpers that merge a realtime `bid:new` event into the item page's
 * cached item and bid history so the live state matches what a reload of
 * `/api/auctions/[id]/items/[itemId]` would return.
 */

/** Currency profile fields the item API serializes on each bid. */
export interface LiveBidCurrencyProfile {
  id: string;
  symbol: string;
  inputMode: "SCALAR" | "DENOMINATION";
  fractionMode: "INTEGER_ONLY" | "DECIMAL";
  precision: number;
  denominationConfig: unknown;
}

export interface LiveBid {
  id: string;
  amount: number;
  normalizedAmount: number | null;
  enteredRepresentation: unknown;
  currencyProfile: LiveBidCurrencyProfile | null;
  createdAt: string;
  isAnonymous: boolean;
  user: { id: string; name: string | null } | null;
}

export interface LiveItemFields {
  currentBid: number | null;
  highestBidderId: string | null;
  endDate: string | null;
}

export interface LiveBidState {
  item: LiveItemFields;
  bids: LiveBid[];
}

/**
 * An auction currency profile as `/api/auctions/[id]/currencies` returns it
 * (archived profiles included). Extra fields such as rules are ignored.
 */
export type CurrencyProfileSource = LiveBidCurrencyProfile;

export interface BidCurrencyResolution {
  profile: LiveBidCurrencyProfile | null;
  /** False when the event names a profile the client cannot find yet. */
  resolved: boolean;
}

/**
 * Resolve a bid's currency profile id to the shape the item API serializes.
 * A bid without a profile id is stored with no profile, so `null` is the
 * authoritative value for it.
 */
export function resolveBidCurrencyProfile(
  currencyProfileId: string | null | undefined,
  profiles: readonly CurrencyProfileSource[] | null | undefined,
): BidCurrencyResolution {
  if (!currencyProfileId) {
    return { profile: null, resolved: true };
  }

  const match = profiles?.find((profile) => profile.id === currencyProfileId);
  if (!match) {
    return { profile: null, resolved: false };
  }

  return {
    profile: {
      id: match.id,
      symbol: match.symbol,
      inputMode: match.inputMode,
      fractionMode: match.fractionMode,
      precision: match.precision,
      denominationConfig: match.denominationConfig,
    },
    resolved: true,
  };
}

export interface BidMergeResult<TState> {
  state: TState;
  /**
   * True when the merged bid could not be rendered exactly as the server
   * would for this viewer (unknown currency profile, or a hidden bidder),
   * so the caller should refetch authoritative item state.
   */
  needsRevalidation: boolean;
}

/**
 * Apply a `bid:new` event to the cached item state. Returns the unchanged
 * state when the bid is already present: after placing a bid the page
 * refetches the item, and the bidder also receives the bid's realtime echo.
 */
export function applyBidNewEvent<TState extends LiveBidState>(
  current: TState,
  event: BidNewEvent,
  profiles: readonly CurrencyProfileSource[] | null | undefined,
): BidMergeResult<TState> {
  if (current.bids.some((bid) => bid.id === event.bidId)) {
    return { state: current, needsRevalidation: false };
  }

  const { profile, resolved } = resolveBidCurrencyProfile(
    event.currencyProfileId,
    profiles,
  );

  // A hidden bidder arrives without an id. An older payload may still carry
  // one next to `isAnonymous`, and it must never be stored.
  const bidderId = event.isAnonymous ? undefined : event.bidderId;
  const hidden = bidderId === undefined;

  const newBid: LiveBid = {
    id: event.bidId,
    amount: event.amount,
    normalizedAmount: event.normalizedAmount ?? null,
    enteredRepresentation: event.enteredRepresentation,
    currencyProfile: profile,
    createdAt: event.timestamp,
    isAnonymous: hidden,
    user: hidden ? null : { id: bidderId, name: event.bidderName },
  };

  return {
    state: {
      ...current,
      item: {
        ...current.item,
        currentBid: event.highestBid,
        // Unknown for a hidden bidder; null reads as "not you" until the
        // refetch says whether this viewer placed it.
        highestBidderId: hidden ? null : bidderId,
        // Anti-snipe extensions carry the new end time.
        ...(event.newEndDate ? { endDate: event.newEndDate } : {}),
      },
      bids: [newBid, ...current.bids],
    },
    // The item API knows what this viewer may see of a hidden bidder: the
    // owner sees the name and the bidder sees themself as highest.
    needsRevalidation: !resolved || hidden,
  };
}

export interface BidRevalidationTracker {
  /** Remember that a merged bid still needs authoritative state. */
  record(result: Pick<BidMergeResult<unknown>, "needsRevalidation">): void;
  /** Whether a refetch is still owed for an earlier bid that needed one. */
  shouldRevalidate(): boolean;
  /** Call once a refetch has been applied to the cache. */
  settle(): void;
}

/**
 * Tracks whether any merged bid is still waiting for authoritative state.
 * A later bid that resolves does not clear the debt: SWR discards a refetch
 * that a newer mutation overlaps, so every bid mutation must keep asking for
 * a refetch until one succeeds.
 */
export function createBidRevalidationTracker(): BidRevalidationTracker {
  let pending = false;

  return {
    record(result) {
      if (result.needsRevalidation) pending = true;
    },
    shouldRevalidate() {
      return pending;
    },
    settle() {
      pending = false;
    },
  };
}
