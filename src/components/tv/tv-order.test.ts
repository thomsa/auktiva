import test from "node:test";
import assert from "node:assert/strict";
import type { LadderBid } from "@/lib/ladder-bid";
import {
  findLatestTvBid,
  latestBidTime,
  orderTvLots,
  sessionNewBidItemId,
} from "./tv-order";

interface Lot {
  id: string;
  isPublished: boolean;
  lotNumber: number | null;
  lastBidAt: string | null;
  lastBids: LadderBid[];
}

const NOW = Date.parse("2026-11-30T12:00:00.000Z");

function minutesAgo(minutes: number): string {
  return new Date(NOW - minutes * 60_000).toISOString();
}

function lot(
  lotNumber: number,
  bidMinutesAgo: number | null = null,
  overrides: Partial<Lot> = {},
): Lot {
  const lastBidAt = bidMinutesAgo === null ? null : minutesAgo(bidMinutesAgo);
  return {
    id: `lot-${lotNumber}`,
    isPublished: true,
    lotNumber,
    lastBidAt,
    lastBids: lastBidAt
      ? [
          {
            id: `bid-${lotNumber}`,
            amount: 10 * lotNumber,
            enteredRepresentation: null,
            currencyProfileId: null,
            createdAt: lastBidAt,
            bidderName: "Anna R.",
            isAnonymous: false,
            isMine: false,
          },
        ]
      : [],
    ...overrides,
  };
}

function ids(lots: readonly Lot[]): string[] {
  return lots.map((item) => item.id);
}

test("orders lots by their most recent bid, newest first", () => {
  const lots = [lot(1, 9), lot(2, 2), lot(3, 5)];
  assert.deepEqual(ids(orderTvLots(lots)), ["lot-2", "lot-3", "lot-1"]);
});

test("puts lots without bids last, in lot order", () => {
  const lots = [lot(4), lot(1, 9), lot(2), lot(3, 5)];
  assert.deepEqual(ids(orderTvLots(lots)), [
    "lot-3",
    "lot-1",
    "lot-2",
    "lot-4",
  ]);
});

test("breaks ties on the same bid time by lot number", () => {
  const lots = [lot(7, 3), lot(2, 3), lot(5, 3)];
  assert.deepEqual(ids(orderTvLots(lots)), ["lot-2", "lot-5", "lot-7"]);
});

test("places lots without a lot number after numbered ones", () => {
  const lots = [lot(3), lot(0, null, { id: "unnumbered", lotNumber: null })];
  assert.deepEqual(ids(orderTvLots(lots)), ["lot-3", "unnumbered"]);
});

test("caps the grid at nine lots, keeping the most recently bid", () => {
  const lots = Array.from({ length: 14 }, (_, index) =>
    lot(index + 1, index < 11 ? index + 1 : null),
  );
  const shown = orderTvLots(lots);
  assert.equal(shown.length, 9);
  assert.deepEqual(ids(shown), [
    "lot-1",
    "lot-2",
    "lot-3",
    "lot-4",
    "lot-5",
    "lot-6",
    "lot-7",
    "lot-8",
    "lot-9",
  ]);
});

test("honours a custom cap", () => {
  assert.deepEqual(ids(orderTvLots([lot(1, 1), lot(2, 2)], 1)), ["lot-1"]);
});

test("never shows drafts, even with bids", () => {
  const lots = [lot(1, 1, { isPublished: false }), lot(2, 5), lot(3)];
  assert.deepEqual(ids(orderTvLots(lots)), ["lot-2", "lot-3"]);
});

test("brings a bid on a lot outside the top nine to the front", () => {
  const lots = Array.from({ length: 12 }, (_, index) => lot(index + 1, index));
  assert.equal(orderTvLots(lots).includes(lots[11]), false);
  const rebid = lots.map((item) =>
    item.id === "lot-12" ? { ...item, lastBidAt: minutesAgo(-1) } : item,
  );
  const shown = orderTvLots(rebid);
  assert.equal(shown[0].id, "lot-12");
  assert.equal(shown.length, 9);
  assert.equal(
    shown.some((item) => item.id === "lot-9"),
    false,
  );
});

test("finds the latest bid across published lots", () => {
  const latest = findLatestTvBid([lot(1, 4), lot(2, 1), lot(3)]);
  assert.equal(latest?.item.id, "lot-2");
  assert.equal(latest?.bid.id, "bid-2");
});

test("reports no latest bid when no lot has one", () => {
  assert.equal(findLatestTvBid([lot(1), lot(2)]), null);
});

test("reports the latest bid time, or null without bids", () => {
  assert.equal(latestBidTime([lot(1, 4), lot(2, 1)]), NOW - 60_000);
  assert.equal(latestBidTime([lot(1)]), null);
});

test("marks no lot as new until a bid lands after the view opened", () => {
  const lots = [lot(1, 4), lot(2, 1)];
  assert.equal(sessionNewBidItemId(lots, latestBidTime(lots)), null);
});

test("marks the lot that took a bid after the view opened", () => {
  const opened = [lot(1, 4), lot(2, 1)];
  const later = [lot(1, 0), lot(2, 1)];
  assert.equal(sessionNewBidItemId(later, latestBidTime(opened)), "lot-1");
});

test("marks the first bid of an auction that opened without bids", () => {
  const opened = [lot(1), lot(2)];
  const later = [lot(1), lot(2, 0)];
  assert.equal(sessionNewBidItemId(later, latestBidTime(opened)), "lot-2");
});
