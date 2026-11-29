import assert from "node:assert/strict";
import test from "node:test";
import { formatAuctionBidDisplay } from "@/lib/currency-display";
import type { BidNewEvent } from "./events";
import {
  applyBidNewEvent,
  createBidRevalidationTracker,
  resolveBidCurrencyProfile,
  type CurrencyProfileSource,
  type LiveBid,
} from "./bid-merge";

const goldProfile = {
  id: "profile_gold",
  code: "GSC",
  name: "Gold, Silver, Copper",
  symbol: "G",
  inputMode: "DENOMINATION" as const,
  fractionMode: "INTEGER_ONLY" as const,
  precision: 0,
  denominationConfig: {
    components: [
      { key: "gold", label: "Gold", factor: 100 },
      { key: "silver", label: "Silver", factor: 10 },
      { key: "copper", label: "Copper", factor: 1 },
    ],
  },
  isBase: true,
  isArchived: false,
  rules: [],
};

const archivedPoundProfile = {
  id: "profile_gbp_old",
  code: "GBP",
  name: "Pound",
  symbol: "£",
  inputMode: "SCALAR" as const,
  fractionMode: "DECIMAL" as const,
  precision: 2,
  denominationConfig: null,
  isBase: false,
  isArchived: true,
  rules: [],
};

const profiles: CurrencyProfileSource[] = [goldProfile, archivedPoundProfile];

function makeState(bids: LiveBid[] = []) {
  return {
    item: {
      id: "item_1",
      name: "Lantern",
      currency: { code: "GBP", name: "Pound", symbol: "£" },
      currentBid: 300 as number | null,
      highestBidderId: "user_prev" as string | null,
      endDate: "2026-12-01T12:00:00.000Z" as string | null,
    },
    bids,
  };
}

function makeEvent(overrides: Partial<BidNewEvent> = {}): BidNewEvent {
  return {
    itemId: "item_1",
    auctionId: "auction_1",
    bidId: "bid_new",
    amount: 360,
    currencyCode: "GBP",
    normalizedAmount: 360,
    enteredRepresentation: {
      components: { gold: 3, silver: 2, copper: 40 },
    },
    currencyProfileId: goldProfile.id,
    bidderId: "user_bidder",
    bidderName: "Ada",
    isAnonymous: false,
    timestamp: "2026-11-29T10:00:00.000Z",
    highestBid: 360,
    ...overrides,
  };
}

function display(bid: LiveBid) {
  return formatAuctionBidDisplay({
    amount: bid.amount,
    enteredRepresentation: bid.enteredRepresentation,
    profile: bid.currencyProfile,
    fallbackSymbol: "£",
  });
}

test("a bid in a denomination profile renders its denominations live", () => {
  const { state, needsRevalidation } = applyBidNewEvent(
    makeState(),
    makeEvent(),
    profiles,
  );

  assert.equal(needsRevalidation, false);
  assert.equal(state.bids.length, 1);
  // Same fields the item API selects for bid.currencyProfile.
  assert.deepEqual(state.bids[0].currencyProfile, {
    id: goldProfile.id,
    symbol: goldProfile.symbol,
    inputMode: goldProfile.inputMode,
    fractionMode: goldProfile.fractionMode,
    precision: goldProfile.precision,
    denominationConfig: goldProfile.denominationConfig,
  });
  assert.equal(display(state.bids[0]), "3 Gold • 2 Silver • 40 Copper");
});

test("a bid without a profile id keeps no profile and the plain format", () => {
  const { state, needsRevalidation } = applyBidNewEvent(
    makeState(),
    makeEvent({ currencyProfileId: undefined, enteredRepresentation: 360 }),
    profiles,
  );

  assert.equal(needsRevalidation, false);
  assert.equal(state.bids[0].currencyProfile, null);
  assert.equal(display(state.bids[0]), "£360.00");
});

test("a bid in an archived profile still resolves that profile", () => {
  const { state, needsRevalidation } = applyBidNewEvent(
    makeState(),
    makeEvent({
      currencyProfileId: archivedPoundProfile.id,
      enteredRepresentation: 12.5,
      amount: 12.5,
    }),
    profiles,
  );

  assert.equal(needsRevalidation, false);
  assert.equal(state.bids[0].currencyProfile?.id, archivedPoundProfile.id);
  assert.equal(display(state.bids[0]), "£12.50");
});

test("an unknown profile id inserts the bid and asks for revalidation", () => {
  const unknown = applyBidNewEvent(
    makeState(),
    makeEvent({ currencyProfileId: "profile_created_later" }),
    profiles,
  );
  assert.equal(unknown.needsRevalidation, true);
  assert.equal(unknown.state.bids[0].id, "bid_new");
  assert.equal(unknown.state.bids[0].currencyProfile, null);

  // The currency context has not loaded yet.
  const notLoaded = applyBidNewEvent(makeState(), makeEvent(), undefined);
  assert.equal(notLoaded.needsRevalidation, true);
  assert.equal(notLoaded.state.item.currentBid, 360);
});

test("a bid already in the history leaves the state unchanged", () => {
  const first = applyBidNewEvent(makeState(), makeEvent(), profiles).state;
  const again = applyBidNewEvent(first, makeEvent(), undefined);

  assert.equal(again.state, first);
  assert.equal(again.needsRevalidation, false);
  assert.equal(again.state.bids.length, 1);
});

test("the item takes the new highest bid and bidder", () => {
  const previous: LiveBid = {
    id: "bid_prev",
    amount: 300,
    normalizedAmount: 300,
    enteredRepresentation: null,
    currencyProfile: null,
    createdAt: "2026-11-29T09:00:00.000Z",
    isAnonymous: false,
    user: { id: "user_prev", name: "Bo" },
  };
  const before = makeState([previous]);
  const { state } = applyBidNewEvent(before, makeEvent(), profiles);

  assert.equal(state.item.currentBid, 360);
  assert.equal(state.item.highestBidderId, "user_bidder");
  assert.equal(state.item.endDate, before.item.endDate);
  assert.equal(state.item.name, "Lantern");
  assert.deepEqual(
    state.bids.map((bid) => bid.id),
    ["bid_new", "bid_prev"],
  );
  assert.deepEqual(state.bids[0].user, { id: "user_bidder", name: "Ada" });
  assert.equal(state.bids[0].createdAt, "2026-11-29T10:00:00.000Z");
  // The input state is not mutated.
  assert.equal(before.item.currentBid, 300);
  assert.equal(before.bids.length, 1);
});

test("an anti-snipe extension moves the item end date", () => {
  const { state } = applyBidNewEvent(
    makeState(),
    makeEvent({ newEndDate: "2026-12-01T12:05:00.000Z" }),
    profiles,
  );

  assert.equal(state.item.endDate, "2026-12-01T12:05:00.000Z");
});

/** A hidden bidder's event as the server now publishes it: no id key. */
function makeHiddenEvent(overrides: Partial<BidNewEvent> = {}): BidNewEvent {
  const event = makeEvent({
    isAnonymous: true,
    bidderName: null,
    ...overrides,
  });
  delete event.bidderId;
  return event;
}

test("a hidden bidder is stored without identity and asks for a refetch", () => {
  const event = makeHiddenEvent();
  assert.equal("bidderId" in event, false);

  // The currency profile resolves, yet the viewer-specific state does not.
  const { state, needsRevalidation } = applyBidNewEvent(
    makeState(),
    event,
    profiles,
  );

  assert.equal(needsRevalidation, true);
  assert.equal(state.bids[0].isAnonymous, true);
  assert.equal(state.bids[0].user, null);
  assert.equal(state.item.highestBidderId, null);
  assert.equal(state.item.currentBid, 360);
  // Currency display is unaffected by the hidden identity.
  assert.equal(display(state.bids[0]), "3 Gold • 2 Silver • 40 Copper");
});

test("an event without a bidder id is hidden even if not flagged", () => {
  const event = makeEvent({ isAnonymous: false });
  delete event.bidderId;
  const { state, needsRevalidation } = applyBidNewEvent(
    makeState(),
    event,
    profiles,
  );

  assert.equal(needsRevalidation, true);
  assert.equal(state.bids[0].isAnonymous, true);
  assert.equal(state.bids[0].user, null);
  assert.equal(state.item.highestBidderId, null);
});

test("a legacy anonymous payload with a bidder id never stores the id", () => {
  const { state, needsRevalidation } = applyBidNewEvent(
    makeState(),
    makeEvent({ isAnonymous: true, bidderName: null, bidderId: "user_secret" }),
    profiles,
  );

  assert.equal(needsRevalidation, true);
  assert.equal(state.bids[0].user, null);
  assert.equal(state.item.highestBidderId, null);
  assert.equal(JSON.stringify(state).includes("user_secret"), false);
});

test("a named bidder keeps the id and needs no refetch once resolved", () => {
  const { state, needsRevalidation } = applyBidNewEvent(
    makeState(),
    makeEvent(),
    profiles,
  );

  assert.equal(needsRevalidation, false);
  assert.equal(state.bids[0].isAnonymous, false);
  assert.deepEqual(state.bids[0].user, { id: "user_bidder", name: "Ada" });
  assert.equal(state.item.highestBidderId, "user_bidder");
});

test("a hidden bid with an unknown profile still asks for one refetch", () => {
  const { state, needsRevalidation } = applyBidNewEvent(
    makeState(),
    makeHiddenEvent({ currencyProfileId: "profile_created_later" }),
    profiles,
  );

  assert.equal(needsRevalidation, true);
  assert.equal(state.bids[0].currencyProfile, null);
  assert.equal(state.item.highestBidderId, null);
});

test("a repeated hidden bid is a dedup", () => {
  const first = applyBidNewEvent(makeState(), makeHiddenEvent(), profiles);
  const again = applyBidNewEvent(first.state, makeHiddenEvent(), profiles);

  assert.equal(again.state, first.state);
  assert.equal(again.needsRevalidation, false);
});

test("a refetch stays owed after a hidden bid and a later named bid", () => {
  const tracker = createBidRevalidationTracker();

  const hidden = applyBidNewEvent(
    makeState(),
    makeHiddenEvent({ bidId: "bid_hidden" }),
    profiles,
  );
  tracker.record(hidden);
  assert.equal(tracker.shouldRevalidate(), true);

  const named = applyBidNewEvent(
    hidden.state,
    makeEvent({ bidId: "bid_named", amount: 400, highestBid: 400 }),
    profiles,
  );
  tracker.record(named);
  assert.equal(named.needsRevalidation, false);
  assert.equal(named.state.item.highestBidderId, "user_bidder");
  assert.equal(tracker.shouldRevalidate(), true);

  tracker.settle();
  assert.equal(tracker.shouldRevalidate(), false);
});

test("resolveBidCurrencyProfile treats a missing id as resolved", () => {
  assert.deepEqual(resolveBidCurrencyProfile(undefined, undefined), {
    profile: null,
    resolved: true,
  });
  assert.deepEqual(resolveBidCurrencyProfile(null, profiles), {
    profile: null,
    resolved: true,
  });
});

test("a refetch stays owed until one succeeds, even after resolved bids", () => {
  const tracker = createBidRevalidationTracker();
  assert.equal(tracker.shouldRevalidate(), false);

  // Bid A names a profile the page has not loaded.
  const first = applyBidNewEvent(
    makeState(),
    makeEvent({ bidId: "bid_a", currencyProfileId: "profile_created_later" }),
    profiles,
  );
  tracker.record(first);
  assert.equal(tracker.shouldRevalidate(), true);

  // Bid B resolves, and a repeat of B is a dedup. Its mutation would make
  // SWR drop A's refetch, so B must ask for a refetch as well.
  const second = applyBidNewEvent(
    first.state,
    makeEvent({ bidId: "bid_b", amount: 400, highestBid: 400 }),
    profiles,
  );
  tracker.record(second);
  assert.equal(second.needsRevalidation, false);
  assert.equal(tracker.shouldRevalidate(), true);
  tracker.record(
    applyBidNewEvent(second.state, makeEvent({ bidId: "bid_b" }), profiles),
  );
  assert.equal(tracker.shouldRevalidate(), true);

  // A kept refetch settles the debt; later resolved bids need none.
  tracker.settle();
  assert.equal(tracker.shouldRevalidate(), false);
  tracker.record(
    applyBidNewEvent(
      second.state,
      makeEvent({ bidId: "bid_c", amount: 450, highestBid: 450 }),
      profiles,
    ),
  );
  assert.equal(tracker.shouldRevalidate(), false);
});
