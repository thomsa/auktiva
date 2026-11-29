import assert from "node:assert/strict";
import test from "node:test";
import { buildBidNewEvent, type BidNewEventInput } from "./bid-event";

function makeInput(
  overrides: Partial<BidNewEventInput> = {},
): BidNewEventInput {
  return {
    itemId: "item_1",
    auctionId: "auction_1",
    bidId: "bid_1",
    amount: 360,
    currencyCode: "GBP",
    normalizedAmount: 360,
    enteredRepresentation: { components: { gold: 3, silver: 2, copper: 40 } },
    currencyProfileId: "profile_gold",
    bidderId: "user_bidder",
    bidderName: "Ada",
    bidIsAnonymous: false,
    bidderVisibility: "VISIBLE",
    itemBidderAnonymous: false,
    timestamp: "2026-11-29T10:00:00.000Z",
    highestBid: 360,
    newEndDate: "2026-12-01T12:05:00.000Z",
    ...overrides,
  };
}

const bidFields = {
  itemId: "item_1",
  auctionId: "auction_1",
  bidId: "bid_1",
  amount: 360,
  currencyCode: "GBP",
  normalizedAmount: 360,
  enteredRepresentation: { components: { gold: 3, silver: 2, copper: 40 } },
  currencyProfileId: "profile_gold",
  timestamp: "2026-11-29T10:00:00.000Z",
  highestBid: 360,
  newEndDate: "2026-12-01T12:05:00.000Z",
};

function assertHidden(input: BidNewEventInput) {
  const event = buildBidNewEvent(input);
  assert.equal("bidderId" in event, false);
  assert.equal(event.bidderName, null);
  assert.equal(event.isAnonymous, true);
  const wire = JSON.stringify(event);
  assert.equal(wire.includes("user_bidder"), false);
  assert.equal(wire.includes("Ada"), false);
  assert.deepEqual(event, {
    ...bidFields,
    bidderName: null,
    isAnonymous: true,
  });
}

test("every bid in an ANONYMOUS auction is published without identity", () => {
  assertHidden(makeInput({ bidderVisibility: "ANONYMOUS" }));
  // Even if a caller passes a stored flag the mode does not use.
  assertHidden(
    makeInput({ bidderVisibility: "ANONYMOUS", bidIsAnonymous: true }),
  );
});

test("an anonymous PER_BID bid is published without identity", () => {
  assertHidden(
    makeInput({ bidderVisibility: "PER_BID", bidIsAnonymous: true }),
  );
});

test("a named PER_BID bid keeps the bidder id and name", () => {
  const event = buildBidNewEvent(
    makeInput({ bidderVisibility: "PER_BID", bidIsAnonymous: false }),
  );
  assert.deepEqual(event, {
    ...bidFields,
    bidderId: "user_bidder",
    bidderName: "Ada",
    isAnonymous: false,
  });
});

test("a VISIBLE auction bid keeps the bidder id and name", () => {
  const event = buildBidNewEvent(makeInput());
  assert.equal(event.bidderId, "user_bidder");
  assert.equal(event.bidderName, "Ada");
  assert.equal(event.isAnonymous, false);
  assert.deepEqual(event, {
    ...bidFields,
    bidderId: "user_bidder",
    bidderName: "Ada",
    isAnonymous: false,
  });
});

test("a bid in a legacy ITEM_CHOICE auction is published without identity", () => {
  assertHidden(makeInput({ bidderVisibility: "ITEM_CHOICE" }));
});

test("a bid in an unknown mode is published without identity", () => {
  assertHidden(makeInput({ bidderVisibility: "SOMETHING_NEW" }));
});

test("the item's bidderAnonymous flag hides the bidder in every mode", () => {
  for (const bidderVisibility of ["VISIBLE", "PER_BID", "ANONYMOUS"]) {
    assertHidden(makeInput({ bidderVisibility, itemBidderAnonymous: true }));
  }
});

test("a named bidder without a profile name is sent with a null name", () => {
  const event = buildBidNewEvent(makeInput({ bidderName: null }));
  assert.equal(event.bidderId, "user_bidder");
  assert.equal(event.bidderName, null);
  assert.equal(event.isAnonymous, false);
});
