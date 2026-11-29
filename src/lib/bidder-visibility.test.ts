import assert from "node:assert/strict";
import test from "node:test";
import {
  isBidderIdentityHidden,
  redactHighestBidderId,
  redactListedHighestBidderId,
  redactListedItemBidderIds,
} from "./bidder-visibility";

test("isBidderIdentityHidden follows the auction mode and per-bid flag", () => {
  assert.equal(isBidderIdentityHidden("VISIBLE", false), false);
  assert.equal(isBidderIdentityHidden("VISIBLE", true), false);
  assert.equal(isBidderIdentityHidden("ANONYMOUS", false), true);
  assert.equal(isBidderIdentityHidden("ANONYMOUS", true), true);
  assert.equal(isBidderIdentityHidden("PER_BID", false), false);
  assert.equal(isBidderIdentityHidden("PER_BID", true), true);
});

const named = (id: string) => ({ user: { id } });
const anonymous = { user: null };

test("the viewer always sees their own highest bid", () => {
  assert.equal(redactHighestBidderId("me", "me", [anonymous]), "me");
  assert.equal(redactHighestBidderId("me", "me", []), "me");
});

test("a top bid the viewer may see keeps the highest bidder id", () => {
  // Item owner and VISIBLE auctions receive every bidder.
  assert.equal(
    redactHighestBidderId("user_a", "owner", [named("user_a"), named("b")]),
    "user_a",
  );
  // A named PER_BID top bid.
  assert.equal(
    redactHighestBidderId("user_a", "viewer", [named("user_a")]),
    "user_a",
  );
});

test("a hidden top bid redacts the highest bidder id", () => {
  // ANONYMOUS auctions, or an anonymous PER_BID top bid, for other members.
  assert.equal(
    redactHighestBidderId("user_a", "viewer", [anonymous, named("user_b")]),
    null,
  );
  // A visible lower bid by the same user does not reveal the top bidder.
  assert.equal(
    redactHighestBidderId("user_a", "viewer", [anonymous, named("user_a")]),
    null,
  );
  // A top bid naming someone else does not confirm this id either.
  assert.equal(
    redactHighestBidderId("user_a", "viewer", [named("user_b")]),
    null,
  );
});

test("no highest bidder or no bids gives null", () => {
  assert.equal(redactHighestBidderId(null, "viewer", []), null);
  assert.equal(redactHighestBidderId(null, "viewer", [named("user_a")]), null);
  assert.equal(redactHighestBidderId("user_a", "viewer", []), null);
});

const member = { isItemOwner: false };

test("a listed item keeps the viewer's own highest bid in every mode", () => {
  for (const bidderVisibility of ["VISIBLE", "ANONYMOUS", "PER_BID"]) {
    assert.equal(
      redactListedHighestBidderId("me", "me", { ...member, bidderVisibility }),
      "me",
    );
  }
});

test("the item owner keeps the listed highest bidder in every mode", () => {
  for (const bidderVisibility of ["VISIBLE", "ANONYMOUS", "PER_BID"]) {
    assert.equal(
      redactListedHighestBidderId("user_a", "owner", {
        isItemOwner: true,
        bidderVisibility,
      }),
      "user_a",
    );
  }
});

test("a VISIBLE auction keeps the listed highest bidder for members", () => {
  assert.equal(
    redactListedHighestBidderId("user_a", "viewer", {
      ...member,
      bidderVisibility: "VISIBLE",
    }),
    "user_a",
  );
});

test("ANONYMOUS and PER_BID lists hide another member's highest bid", () => {
  // PER_BID too: a list does not load the top bid's anonymity flag.
  for (const bidderVisibility of ["ANONYMOUS", "PER_BID", "UNKNOWN"]) {
    assert.equal(
      redactListedHighestBidderId("user_a", "viewer", {
        ...member,
        bidderVisibility,
      }),
      null,
    );
  }
});

test("a listed item without a highest bidder stays null", () => {
  assert.equal(
    redactListedHighestBidderId(null, "viewer", {
      isItemOwner: true,
      bidderVisibility: "VISIBLE",
    }),
    null,
  );
});

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "item_1",
    name: "Lantern",
    creatorId: "owner",
    currentBid: 360,
    highestBidderId: "user_a" as string | null,
    winnerNotifiedUserId: "user_a" as string | null,
    winnerNotifiedAmount: 360,
    creator: { id: "owner", name: "Olu", email: "owner@auktiva.example" },
    ...overrides,
  };
}

test("an item row hides both bidder ids from members of hidden modes", () => {
  for (const bidderVisibility of ["ANONYMOUS", "PER_BID"]) {
    const row = makeRow();
    const redacted = redactListedItemBidderIds(row, "viewer", bidderVisibility);
    assert.equal(redacted.highestBidderId, null);
    assert.equal(redacted.winnerNotifiedUserId, null);
    assert.equal(JSON.stringify(redacted).includes("user_a"), false);
    // Every other field is left as it was, and the input is not mutated.
    assert.deepEqual(redacted, {
      ...row,
      highestBidderId: null,
      winnerNotifiedUserId: null,
    });
    assert.equal(row.highestBidderId, "user_a");
  }
});

test("an item row keeps bidder ids for self, the owner and VISIBLE", () => {
  const row = makeRow();
  for (const [viewerId, bidderVisibility] of [
    ["user_a", "ANONYMOUS"],
    ["owner", "ANONYMOUS"],
    ["owner", "PER_BID"],
    ["viewer", "VISIBLE"],
  ]) {
    const redacted = redactListedItemBidderIds(row, viewerId, bidderVisibility);
    assert.equal(redacted.highestBidderId, "user_a");
    assert.equal(redacted.winnerNotifiedUserId, "user_a");
  }
});

test("each bidder id on an item row is judged on its own", () => {
  // The viewer was told they won, but a later bidder now leads.
  const row = makeRow({
    highestBidderId: "user_b",
    winnerNotifiedUserId: "me",
  });
  const redacted = redactListedItemBidderIds(row, "me", "ANONYMOUS");
  assert.equal(redacted.highestBidderId, null);
  assert.equal(redacted.winnerNotifiedUserId, "me");

  const empty = redactListedItemBidderIds(
    makeRow({ highestBidderId: null, winnerNotifiedUserId: null }),
    "viewer",
    "VISIBLE",
  );
  assert.equal(empty.highestBidderId, null);
  assert.equal(empty.winnerNotifiedUserId, null);
});
