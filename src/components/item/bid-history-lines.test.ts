import test from "node:test";
import assert from "node:assert/strict";
import {
  bidderInitial,
  collectCurrencyProfiles,
  toHistoryLines,
  type ItemHistoryBid,
} from "./bid-history-lines";

const euro = { id: "eur", symbol: "€" };

function bid(overrides: Partial<ItemHistoryBid> & { id: string }) {
  return {
    amount: 10,
    enteredRepresentation: null,
    currencyProfile: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    isAnonymous: false,
    user: { id: "u-other", name: "Gábor T." },
    ...overrides,
  } satisfies ItemHistoryBid;
}

test("bids are listed newest first, not in the server's amount order", () => {
  const lines = toHistoryLines(
    [
      bid({ id: "b", amount: 30, createdAt: "2026-12-01T10:00:00.000Z" }),
      bid({ id: "c", amount: 20, createdAt: "2026-12-02T10:00:00.000Z" }),
      bid({ id: "a", amount: 10, createdAt: "2026-11-30T10:00:00.000Z" }),
    ],
    "u-me",
  );

  assert.deepEqual(
    lines.map((line) => line.id),
    ["c", "b", "a"],
  );
});

test("bids placed at the same moment put the higher amount first", () => {
  const lines = toHistoryLines(
    [bid({ id: "low", amount: 40 }), bid({ id: "high", amount: 45 })],
    "u-me",
  );

  assert.deepEqual(
    lines.map((line) => line.id),
    ["high", "low"],
  );
});

test("the input order is left untouched", () => {
  const bids = [
    bid({ id: "old", createdAt: "2026-11-30T10:00:00.000Z" }),
    bid({ id: "new", createdAt: "2026-12-02T10:00:00.000Z" }),
  ];

  toHistoryLines(bids, "u-me");

  assert.deepEqual(
    bids.map((entry) => entry.id),
    ["old", "new"],
  );
});

test("a line knows its bidder, its profile and whether the viewer placed it", () => {
  const [mine, hidden] = toHistoryLines(
    [
      bid({
        id: "mine",
        createdAt: "2026-12-02T10:00:00.000Z",
        currencyProfile: euro,
        user: { id: "u-me", name: "Tamás L." },
      }),
      bid({ id: "hidden", isAnonymous: true, user: null }),
    ],
    "u-me",
  );

  assert.equal(mine.isMine, true);
  assert.equal(mine.bidderName, "Tamás L.");
  assert.equal(mine.currencyProfileId, "eur");
  assert.equal(hidden.isMine, false);
  assert.equal(hidden.bidderName, null);
  assert.equal(hidden.isAnonymous, true);
  assert.equal(hidden.currencyProfileId, null);
});

test("currency profiles are collected once by id", () => {
  const profiles = collectCurrencyProfiles([
    bid({ id: "a", currencyProfile: euro }),
    bid({ id: "b", currencyProfile: euro }),
    bid({ id: "c" }),
  ]);

  assert.deepEqual([...profiles.keys()], ["eur"]);
  assert.equal(profiles.get("eur")?.symbol, "€");
});

test("the avatar initial is the first letter of the name", () => {
  assert.equal(bidderInitial("élise M."), "É");
  assert.equal(bidderInitial("  "), null);
  assert.equal(bidderInitial(null), null);
});
