import test from "node:test";
import assert from "node:assert/strict";
import { formatMinimumInput, getMinimumNextBid } from "@/lib/bid-minimum";

test("an item without bids starts at its starting bid", () => {
  assert.equal(
    getMinimumNextBid({
      startingBid: 25.5,
      minBidIncrement: 2.5,
      currentBid: null,
    }),
    25.5,
  );
});

test("an item with a bid needs the current bid plus the increment", () => {
  assert.equal(
    getMinimumNextBid({
      startingBid: 25.5,
      minBidIncrement: 2.25,
      currentBid: 40.5,
    }),
    42.75,
  );
});

test("integer-only amounts stay whole numbers", () => {
  const noBid = getMinimumNextBid({
    startingBid: 100,
    minBidIncrement: 5,
    currentBid: null,
  });
  const withBid = getMinimumNextBid({
    startingBid: 100,
    minBidIncrement: 5,
    currentBid: 135,
  });

  assert.equal(noBid, 100);
  assert.equal(withBid, 140);
  assert.ok(Number.isInteger(noBid) && Number.isInteger(withBid));
});

test("a zero current bid counts as no bid, as on the item page today", () => {
  assert.equal(
    getMinimumNextBid({ startingBid: 10, minBidIncrement: 1, currentBid: 0 }),
    10,
  );
});

test("the minimum input drops floating-point noise at the profile precision", () => {
  assert.equal(formatMinimumInput(10.1 + 0.2, 2), "10.3");
  assert.equal(formatMinimumInput(0.1 + 0.2, 2), "0.3");
  assert.equal(formatMinimumInput(420, 2), "420");
});

test("the minimum input never rounds below the minimum", () => {
  assert.equal(formatMinimumInput(10.5, 0), "11");
  assert.equal(formatMinimumInput(10.001, 2), "10.01");
  assert.equal(formatMinimumInput(10 + 1e-12, 0), "10");
});
