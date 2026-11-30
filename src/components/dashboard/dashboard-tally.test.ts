import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDashboardTally,
  formatDashboardAmount,
  type BidStats,
} from "@/components/dashboard/dashboard-tally";

const EMPTY_STATS: BidStats = {
  totalBids: 0,
  currencyTotals: [],
  itemsBidOn: 0,
  currentlyWinning: 0,
};

function bidItem(id: string) {
  return { id };
}

test("a member without bids gets an empty tally", () => {
  assert.deepEqual(
    buildDashboardTally({ bidStats: EMPTY_STATS, bidItems: [] }),
    EMPTY_STATS,
  );
});

test("a missing bidStats falls back to an empty tally, like the base dashboard", () => {
  assert.deepEqual(
    buildDashboardTally({ bidStats: undefined, bidItems: [] }),
    EMPTY_STATS,
  );
  assert.deepEqual(
    buildDashboardTally({
      bidStats: null,
      bidItems: [bidItem("a"), bidItem("b")],
    }),
    EMPTY_STATS,
  );
});

test("one currency keeps its single total", () => {
  const tally = buildDashboardTally({
    bidStats: {
      totalBids: 5,
      currencyTotals: [{ code: "EUR", symbol: "€", total: 340 }],
      itemsBidOn: 2,
      currentlyWinning: 1,
    },
    bidItems: [bidItem("a"), bidItem("b")],
  });

  assert.equal(tally.totalBids, 5);
  assert.deepEqual(tally.currencyTotals, [
    { code: "EUR", symbol: "€", total: 340 },
  ]);
  assert.equal(tally.itemsBidOn, 2);
  assert.equal(tally.currentlyWinning, 1);
});

test("two currencies are sorted by amount, largest first, without mutating the input", () => {
  const currencyTotals = [
    { code: "GBP", symbol: "£", total: 85 },
    { code: "EUR", symbol: "€", total: 1240 },
  ];
  const tally = buildDashboardTally({
    bidStats: {
      totalBids: 23,
      currencyTotals,
      itemsBidOn: 9,
      currentlyWinning: 4,
    },
    bidItems: [],
  });

  assert.deepEqual(
    tally.currencyTotals.map((entry) => entry.code),
    ["EUR", "GBP"],
  );
  assert.deepEqual(
    currencyTotals.map((entry) => entry.code),
    ["GBP", "EUR"],
  );
});

test("the tally reports the same values as the dashboard's bidStats", () => {
  const bidStats: BidStats = {
    totalBids: 23,
    currencyTotals: [
      { code: "EUR", symbol: "€", total: 1240 },
      { code: "GBP", symbol: "£", total: 85 },
    ],
    itemsBidOn: 9,
    currentlyWinning: 4,
  };
  const bidItems = Array.from({ length: 9 }, (_, index) =>
    bidItem(`item-${index}`),
  );

  assert.deepEqual(buildDashboardTally({ bidStats, bidItems }), bidStats);
});

test("amounts keep whole numbers whole and show the decimals of fractional amounts", () => {
  assert.equal(formatDashboardAmount(420, "€"), "€420");
  assert.equal(formatDashboardAmount(0, "£"), "£0");
  assert.equal(formatDashboardAmount(12.5, "$"), "$12.50");
  assert.equal(formatDashboardAmount(1240, "Ft"), "Ft1240");
});
