import test from "node:test";
import assert from "node:assert/strict";
import { topBidTotals, tvBidCounts, type TvTotalsSource } from "./tv-totals";

const SYMBOLS: Record<string, string> = { EUR: "€", GBP: "£", HUF: "Ft" };

function lot(
  currentBid: number | null,
  bids: number,
  currencyCode = "EUR",
  isPublished = true,
): TvTotalsSource {
  return {
    isPublished,
    currentBid,
    currencyCode,
    currency: { symbol: SYMBOLS[currencyCode] },
    _count: { bids },
  };
}

test("sums the current top bids for one currency", () => {
  assert.deepEqual(topBidTotals([lot(420, 3), lot(820, 7)]), [
    { currencyCode: "EUR", currencySymbol: "€", total: 1240 },
  ]);
});

test("gives one total per currency, largest first", () => {
  const totals = topBidTotals([
    lot(100, 1, "EUR"),
    lot(900, 2, "GBP"),
    lot(250, 1, "EUR"),
    lot(5000, 4, "HUF"),
  ]);
  assert.deepEqual(
    totals.map(({ currencyCode, total }) => [currencyCode, total]),
    [
      ["HUF", 5000],
      ["GBP", 900],
      ["EUR", 350],
    ],
  );
});

test("leaves lots without bids out of the totals", () => {
  assert.deepEqual(topBidTotals([lot(null, 0), lot(50, 0, "GBP")]), []);
  assert.deepEqual(topBidTotals([lot(60, 1), lot(null, 0)]), [
    { currencyCode: "EUR", currencySymbol: "€", total: 60 },
  ]);
});

test("leaves drafts out of the totals", () => {
  assert.deepEqual(topBidTotals([lot(500, 2, "EUR", false), lot(10, 1)]), [
    { currencyCode: "EUR", currencySymbol: "€", total: 10 },
  ]);
});

test("counts bids and lots with bids over published lots", () => {
  assert.deepEqual(
    tvBidCounts([
      lot(10, 3),
      lot(null, 0),
      lot(20, 5, "GBP"),
      lot(30, 9, "EUR", false),
    ]),
    { bids: 8, lotsWithBids: 2, lots: 3 },
  );
});
