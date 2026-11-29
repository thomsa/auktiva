import test from "node:test";
import assert from "node:assert/strict";
import {
  applyBidNewEventToAuctionItems,
  applyBidOutbidEventToAuctionItems,
  type MergeableAuctionItem,
} from "./auction-bid-merge";
import type { BidNewEvent } from "./events";
import type { LadderBid } from "@/lib/ladder-bid";

const VIEWER = "viewer";
const RIVAL = "rival";

interface TestItem extends MergeableAuctionItem {
  name: string;
}

function ladderBid(id: string, amount: number): LadderBid {
  return {
    id,
    amount,
    enteredRepresentation: null,
    currencyProfileId: null,
    createdAt: "2026-11-30T10:00:00.000Z",
    bidderName: "Earlier bidder",
    isAnonymous: false,
    isMine: false,
  };
}

function item(overrides: Partial<TestItem> = {}): TestItem {
  return {
    id: "item-1",
    name: "Hamper",
    currentBid: 20,
    highestBidderId: null,
    userHasBid: false,
    endDate: "2026-12-01T18:00:00.000Z",
    _count: { bids: 1 },
    lastBidAt: "2026-11-30T10:00:00.000Z",
    lastBids: [ladderBid("bid-1", 20)],
    ...overrides,
  };
}

function bidEvent(overrides: Partial<BidNewEvent> = {}): BidNewEvent {
  return {
    itemId: "item-1",
    auctionId: "auction-1",
    bidId: "bid-2",
    amount: 25,
    currencyCode: "EUR",
    bidderId: RIVAL,
    bidderName: "Rita",
    isAnonymous: false,
    timestamp: "2026-11-30T11:00:00.000Z",
    highestBid: 25,
    ...overrides,
  };
}

test("an event for an unknown item leaves the array untouched", () => {
  const items = [item()];
  const result = applyBidNewEventToAuctionItems(
    items,
    bidEvent({ itemId: "elsewhere" }),
    VIEWER,
  );

  assert.equal(result.items, items);
  assert.equal(result.needsRevalidate, false);
});

test("a bid already on the ladder is ignored", () => {
  const items = [item()];
  const result = applyBidNewEventToAuctionItems(
    items,
    bidEvent({ bidId: "bid-1", amount: 20, highestBid: 20 }),
    VIEWER,
  );

  assert.equal(result.items, items);
  assert.equal(result.needsRevalidate, false);
});

test("a bid below the current bid is treated as stale and ignored", () => {
  const items = [item({ currentBid: 30 })];
  const result = applyBidNewEventToAuctionItems(
    items,
    bidEvent({ bidId: "bid-old", amount: 25, highestBid: 25 }),
    VIEWER,
  );

  assert.equal(result.items, items);
});

test("a named rival bid updates the price, count, time and ladder without mutating", () => {
  const original = item();
  const items = [original];
  const result = applyBidNewEventToAuctionItems(items, bidEvent(), VIEWER);
  const [merged] = result.items;

  assert.notEqual(result.items, items);
  assert.equal(merged.currentBid, 25);
  assert.equal(merged._count.bids, 2);
  assert.equal(merged.lastBidAt, "2026-11-30T11:00:00.000Z");
  assert.equal(merged.name, "Hamper");
  assert.deepEqual(merged.lastBids[0], {
    id: "bid-2",
    amount: 25,
    enteredRepresentation: null,
    currencyProfileId: null,
    createdAt: "2026-11-30T11:00:00.000Z",
    bidderName: "Rita",
    isAnonymous: false,
    isMine: false,
  });
  assert.equal(original.currentBid, 20);
  assert.equal(original._count.bids, 1);
  assert.equal(original.lastBids.length, 1);
  assert.equal(result.needsRevalidate, false);
});

test("other items keep their identity", () => {
  const untouched = item({ id: "item-2" });
  const result = applyBidNewEventToAuctionItems(
    [item(), untouched],
    bidEvent(),
    VIEWER,
  );

  assert.equal(result.items[1], untouched);
});

test("the viewer's own named bid makes them the leader", () => {
  const result = applyBidNewEventToAuctionItems(
    [item({ highestBidderId: null })],
    bidEvent({ bidderId: VIEWER, bidderName: "Vera" }),
    VIEWER,
  );
  const [merged] = result.items;

  assert.equal(merged.highestBidderId, VIEWER);
  assert.equal(merged.userHasBid, true);
  assert.equal(merged.lastBids[0].isMine, true);
  assert.equal(result.needsRevalidate, false);
});

test("a named rival over the viewer's stake marks the viewer outbid", () => {
  const result = applyBidNewEventToAuctionItems(
    [item({ highestBidderId: VIEWER, userHasBid: true })],
    bidEvent(),
    VIEWER,
  );
  const [merged] = result.items;

  assert.equal(merged.highestBidderId, null);
  assert.equal(merged.userHasBid, true);
  assert.equal(result.needsRevalidate, false);
});

test("a hidden bid over the viewer's stake asks for revalidation and keeps the standing", () => {
  const result = applyBidNewEventToAuctionItems(
    [item({ highestBidderId: VIEWER, userHasBid: true })],
    bidEvent({ bidderId: undefined, bidderName: null, isAnonymous: true }),
    VIEWER,
  );
  const [merged] = result.items;

  assert.equal(result.needsRevalidate, true);
  assert.equal(merged.highestBidderId, VIEWER);
  assert.equal(merged.currentBid, 25);
  assert.deepEqual(
    {
      bidderName: merged.lastBids[0].bidderName,
      isAnonymous: merged.lastBids[0].isAnonymous,
      isMine: merged.lastBids[0].isMine,
    },
    { bidderName: null, isAnonymous: true, isMine: false },
  );
});

test("a hidden bid without a stake needs no revalidation", () => {
  const result = applyBidNewEventToAuctionItems(
    [item()],
    bidEvent({ bidderId: undefined, bidderName: null, isAnonymous: true }),
    VIEWER,
  );

  assert.equal(result.needsRevalidate, false);
  assert.equal(result.items[0].highestBidderId, null);
  assert.equal(result.items[0].userHasBid, false);
});

test("the first bid on a lot starts its ladder and count", () => {
  const result = applyBidNewEventToAuctionItems(
    [
      item({
        currentBid: null,
        _count: { bids: 0 },
        lastBidAt: null,
        lastBids: [],
      }),
    ],
    bidEvent({ amount: 10, highestBid: 10 }),
    VIEWER,
  );
  const [merged] = result.items;

  assert.equal(merged.currentBid, 10);
  assert.equal(merged._count.bids, 1);
  assert.equal(merged.lastBidAt, "2026-11-30T11:00:00.000Z");
  assert.deepEqual(
    merged.lastBids.map((bid) => bid.id),
    ["bid-2"],
  );
});

test("an anti-snipe extension moves the end date", () => {
  const result = applyBidNewEventToAuctionItems(
    [item()],
    bidEvent({ newEndDate: "2026-12-01T18:05:00.000Z" }),
    VIEWER,
  );

  assert.equal(result.items[0].endDate, "2026-12-01T18:05:00.000Z");
});

test("without an extension the end date stays", () => {
  const result = applyBidNewEventToAuctionItems([item()], bidEvent(), VIEWER);

  assert.equal(result.items[0].endDate, "2026-12-01T18:00:00.000Z");
});

test("the ladder keeps the newest three lines", () => {
  const result = applyBidNewEventToAuctionItems(
    [
      item({
        currentBid: 30,
        _count: { bids: 3 },
        lastBids: [
          ladderBid("bid-c", 30),
          ladderBid("bid-b", 25),
          ladderBid("bid-a", 20),
        ],
      }),
    ],
    bidEvent({ bidId: "bid-d", amount: 35, highestBid: 35 }),
    VIEWER,
  );

  assert.deepEqual(
    result.items[0].lastBids.map((bid) => bid.id),
    ["bid-d", "bid-c", "bid-b"],
  );
  assert.equal(result.items[0]._count.bids, 4);
});

test("the ladder line keeps the entered representation and currency profile", () => {
  const enteredRepresentation = { unit: "cookies", quantity: 5 };
  const result = applyBidNewEventToAuctionItems(
    [item()],
    bidEvent({ enteredRepresentation, currencyProfileId: "profile-1" }),
    VIEWER,
  );

  assert.equal(
    result.items[0].lastBids[0].enteredRepresentation,
    enteredRepresentation,
  );
  assert.equal(result.items[0].lastBids[0].currencyProfileId, "profile-1");
});

test("an outbid notice marks the viewer outbid and raises the price", () => {
  const items = [item({ highestBidderId: VIEWER, userHasBid: true })];
  const result = applyBidOutbidEventToAuctionItems(items, {
    itemId: "item-1",
    newHighestBid: 40,
  });

  assert.notEqual(result, items);
  assert.equal(result[0].highestBidderId, null);
  assert.equal(result[0].userHasBid, true);
  assert.equal(result[0].currentBid, 40);
  assert.equal(items[0].highestBidderId, VIEWER);
});

test("an outbid notice never lowers a price the page already shows", () => {
  const result = applyBidOutbidEventToAuctionItems(
    [item({ currentBid: 50, highestBidderId: VIEWER, userHasBid: true })],
    { itemId: "item-1", newHighestBid: 40 },
  );

  assert.equal(result[0].currentBid, 50);
  assert.equal(result[0].highestBidderId, null);
});

test("an outbid notice for an unknown item leaves the array untouched", () => {
  const items = [item()];

  assert.equal(
    applyBidOutbidEventToAuctionItems(items, {
      itemId: "elsewhere",
      newHighestBid: 40,
    }),
    items,
  );
});

test("an outbid notice already reflected leaves the array untouched", () => {
  const items = [item({ currentBid: 40, userHasBid: true })];

  assert.equal(
    applyBidOutbidEventToAuctionItems(items, {
      itemId: "item-1",
      newHighestBid: 40,
    }),
    items,
  );
});
