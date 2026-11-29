import test from "node:test";
import assert from "node:assert/strict";
import {
  auctionDetailsKey,
  currentAuctionPageState,
  freshAuctionPageState,
  withAccessLost,
  withKnownName,
} from "./auction-page-state";

test("a move to another auction starts a fresh state", () => {
  const lostA = withAccessLost(
    freshAuctionPageState("A", null),
    auctionDetailsKey("A"),
  );
  assert.equal(lostA.accessLost, true);

  // Same auction: the stored state, unchanged.
  assert.equal(currentAuctionPageState(lostA, "A", null), lostA);

  // Another auction: access is not lost there, and the details fetch
  // (keyed on accessLost) runs again.
  assert.deepEqual(currentAuctionPageState(lostA, "B", "Spring fair"), {
    auctionId: "B",
    accessLost: false,
    knownName: "Spring fair",
  });
});

test("only a 403 for this auction's details marks access as lost", () => {
  const stateB = freshAuctionPageState("B", null);
  assert.equal(withAccessLost(stateB, auctionDetailsKey("A")), stateB);
  assert.equal(withAccessLost(stateB, null), stateB);
  assert.equal(withAccessLost(stateB, auctionDetailsKey("B")).accessLost, true);

  const lost = withAccessLost(stateB, auctionDetailsKey("B"));
  assert.equal(withAccessLost(lost, auctionDetailsKey("B")), lost);
});

test("the last known name survives access loss and never crosses auctions", () => {
  let state = freshAuctionPageState("A", null);
  state = withKnownName(state, { id: "A", name: "Winter market" });
  assert.equal(state.knownName, "Winter market");
  assert.equal(withKnownName(state, { id: "A", name: "Winter market" }), state);

  // SWR drops its data once access is lost: the name stays.
  state = withAccessLost(state, auctionDetailsKey("A"));
  assert.equal(withKnownName(state, undefined), state);
  assert.equal(state.knownName, "Winter market");

  // Details of another auction are never taken as this one's name.
  assert.equal(withKnownName(state, { id: "B", name: "Other" }), state);
  assert.equal(currentAuctionPageState(state, "B", null).knownName, null);
});
