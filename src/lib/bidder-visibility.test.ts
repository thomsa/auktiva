import assert from "node:assert/strict";
import test from "node:test";
import {
  isBidderIdentityHidden,
  redactHighestBidderId,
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
