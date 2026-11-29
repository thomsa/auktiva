import test from "node:test";
import assert from "node:assert/strict";
import { withViewedItemState } from "@/lib/item-sidebar";

const sidebarItem = (id: string) => ({
  id,
  name: id,
  currentBid: 9,
  highestBidderId: "alice",
  endDate: null,
  userHasBid: false,
});

test("the viewed item shows its live bid, leader and end date in the sidebar", () => {
  const items = [sidebarItem("a"), sidebarItem("b")];
  const endDate = "2026-12-01T10:00:00.000Z";

  const result = withViewedItemState(
    items,
    { id: "b", currentBid: 12, highestBidderId: "bob", endDate },
    "owner",
  );

  assert.deepEqual(result[0], items[0]);
  assert.deepEqual(result[1], {
    ...items[1],
    currentBid: 12,
    highestBidderId: "bob",
    endDate,
  });
});

test("a viewer who now leads the viewed item is marked as having bid on it", () => {
  const [result] = withViewedItemState(
    [sidebarItem("a")],
    { id: "a", currentBid: 15, highestBidderId: "bob", endDate: null },
    "bob",
  );

  assert.equal(result.userHasBid, true);
});
