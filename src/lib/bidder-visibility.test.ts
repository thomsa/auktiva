import assert from "node:assert/strict";
import test from "node:test";
import {
  isBidderIdentityHidden,
  redactHighestBidderId,
  redactListedHighestBidderId,
  redactListedItemBidderIds,
  toMemberViewBid,
  type MemberViewBidSource,
} from "./bidder-visibility";

const hidden = (
  bidderVisibility: string,
  bidIsAnonymous: boolean,
  itemBidderAnonymous = false,
) =>
  isBidderIdentityHidden({
    bidderVisibility,
    bidIsAnonymous,
    itemBidderAnonymous,
  });

test("isBidderIdentityHidden: VISIBLE shows every bid", () => {
  assert.equal(hidden("VISIBLE", false), false);
  // Bid.isAnonymous is only stored for PER_BID and is ignored here.
  assert.equal(hidden("VISIBLE", true), false);
});

test("isBidderIdentityHidden: ANONYMOUS hides every bid", () => {
  assert.equal(hidden("ANONYMOUS", false), true);
  assert.equal(hidden("ANONYMOUS", true), true);
});

test("isBidderIdentityHidden: PER_BID follows the per-bid flag", () => {
  assert.equal(hidden("PER_BID", false), false);
  assert.equal(hidden("PER_BID", true), true);
});

test("isBidderIdentityHidden: the legacy ITEM_CHOICE mode hides every bid", () => {
  assert.equal(hidden("ITEM_CHOICE", false), true);
  assert.equal(hidden("ITEM_CHOICE", true), true);
});

test("isBidderIdentityHidden: unknown modes hide every bid", () => {
  for (const mode of ["", "visible", "SOMETHING_NEW", "per_bid"]) {
    assert.equal(hidden(mode, false), true, mode);
    assert.equal(hidden(mode, true), true, mode);
  }
});

test("isBidderIdentityHidden: the item flag hides the bidder in every mode", () => {
  for (const mode of [
    "VISIBLE",
    "ANONYMOUS",
    "PER_BID",
    "ITEM_CHOICE",
    "UNKNOWN",
  ]) {
    assert.equal(hidden(mode, false, true), true, mode);
    assert.equal(hidden(mode, true, true), true, mode);
  }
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

const ALL_MODES = ["VISIBLE", "ANONYMOUS", "PER_BID", "ITEM_CHOICE", "UNKNOWN"];
const member = { isItemOwner: false, itemBidderAnonymous: false };

test("a listed item keeps the viewer's own highest bid in every mode", () => {
  for (const bidderVisibility of ALL_MODES) {
    for (const itemBidderAnonymous of [false, true]) {
      assert.equal(
        redactListedHighestBidderId("me", "me", {
          isItemOwner: false,
          bidderVisibility,
          itemBidderAnonymous,
        }),
        "me",
      );
    }
  }
});

test("the item owner keeps the listed highest bidder in every mode", () => {
  for (const bidderVisibility of ALL_MODES) {
    for (const itemBidderAnonymous of [false, true]) {
      assert.equal(
        redactListedHighestBidderId("user_a", "owner", {
          isItemOwner: true,
          bidderVisibility,
          itemBidderAnonymous,
        }),
        "user_a",
      );
    }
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

test("the item flag hides the listed highest bidder even in a VISIBLE auction", () => {
  assert.equal(
    redactListedHighestBidderId("user_a", "viewer", {
      isItemOwner: false,
      bidderVisibility: "VISIBLE",
      itemBidderAnonymous: true,
    }),
    null,
  );
});

test("ANONYMOUS, PER_BID, ITEM_CHOICE and unknown lists hide another member's highest bid", () => {
  // PER_BID too: a list does not load the top bid's anonymity flag.
  for (const bidderVisibility of [
    "ANONYMOUS",
    "PER_BID",
    "ITEM_CHOICE",
    "UNKNOWN",
  ]) {
    assert.equal(
      redactListedHighestBidderId("user_a", "viewer", {
        ...member,
        bidderVisibility,
      }),
      null,
      bidderVisibility,
    );
  }
});

test("a listed item without a highest bidder stays null", () => {
  assert.equal(
    redactListedHighestBidderId(null, "viewer", {
      isItemOwner: true,
      bidderVisibility: "VISIBLE",
      itemBidderAnonymous: false,
    }),
    null,
  );
});

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "item_1",
    name: "Lantern",
    creatorId: "owner",
    bidderAnonymous: false,
    currentBid: 360,
    highestBidderId: "user_a" as string | null,
    winnerNotifiedUserId: "user_a" as string | null,
    winnerNotifiedAmount: 360,
    creator: { id: "owner", name: "Olu", email: "owner@auktiva.example" },
    ...overrides,
  };
}

test("an item row hides both bidder ids from members of hidden modes", () => {
  const cases: [string, boolean][] = [
    ["ANONYMOUS", false],
    ["PER_BID", false],
    ["ITEM_CHOICE", false],
    ["UNKNOWN", false],
    // The item flag alone hides the bidder in a VISIBLE auction.
    ["VISIBLE", true],
  ];
  for (const [bidderVisibility, bidderAnonymous] of cases) {
    const row = makeRow({ bidderAnonymous });
    const redacted = redactListedItemBidderIds(row, "viewer", bidderVisibility);
    assert.equal(redacted.highestBidderId, null, bidderVisibility);
    assert.equal(redacted.winnerNotifiedUserId, null, bidderVisibility);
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
  const cases: [string, string, boolean][] = [
    ["user_a", "ANONYMOUS", false],
    ["user_a", "ITEM_CHOICE", false],
    ["user_a", "VISIBLE", true],
    ["owner", "ANONYMOUS", false],
    ["owner", "PER_BID", false],
    ["owner", "ITEM_CHOICE", false],
    ["owner", "VISIBLE", true],
    ["viewer", "VISIBLE", false],
  ];
  for (const [viewerId, bidderVisibility, bidderAnonymous] of cases) {
    const row = makeRow({ bidderAnonymous });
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

const VIEWER = "viewer";
const BIDDER = "user_bea_7f";

const ladderSource = (
  overrides: Partial<MemberViewBidSource> = {},
): MemberViewBidSource => ({
  id: "bid_1",
  amount: 25,
  enteredRepresentation: { units: 25 },
  currencyProfileId: "profile_1",
  createdAt: new Date("2026-11-30T10:00:00.000Z"),
  isAnonymous: false,
  userId: BIDDER,
  user: { name: "Bea Bidder" },
  ...overrides,
});

const memberView = (
  bidderVisibility: string,
  overrides: Partial<MemberViewBidSource> = {},
  itemBidderAnonymous = false,
  viewerId = VIEWER,
) =>
  toMemberViewBid(
    ladderSource(overrides),
    { bidderVisibility, itemBidderAnonymous },
    viewerId,
  );

const visibility = (bid: ReturnType<typeof memberView>) => ({
  bidderName: bid.bidderName,
  isAnonymous: bid.isAnonymous,
  isMine: bid.isMine,
});

const NAMED = { bidderName: "Bea Bidder", isAnonymous: false, isMine: false };
const HIDDEN = { bidderName: null, isAnonymous: true, isMine: false };

test("toMemberViewBid: keeps the bid fields and serializes the time", () => {
  assert.deepEqual(memberView("VISIBLE"), {
    id: "bid_1",
    amount: 25,
    enteredRepresentation: { units: 25 },
    currencyProfileId: "profile_1",
    createdAt: "2026-11-30T10:00:00.000Z",
    bidderName: "Bea Bidder",
    isAnonymous: false,
    isMine: false,
  });
  assert.equal(
    memberView("VISIBLE", { createdAt: "2026-11-30T11:00:00.000Z" }).createdAt,
    "2026-11-30T11:00:00.000Z",
  );
  assert.equal(
    memberView("VISIBLE", { enteredRepresentation: undefined })
      .enteredRepresentation,
    null,
  );
});

test("toMemberViewBid: never carries the bidder's id", () => {
  for (const mode of ["VISIBLE", "ANONYMOUS", "PER_BID"]) {
    const serialized = JSON.stringify(memberView(mode));
    assert.equal(serialized.includes(BIDDER), false, mode);
    assert.equal("userId" in memberView(mode), false, mode);
  }
});

test("toMemberViewBid: VISIBLE names every bidder", () => {
  assert.deepEqual(visibility(memberView("VISIBLE")), NAMED);
  assert.deepEqual(
    visibility(memberView("VISIBLE", { isAnonymous: true })),
    NAMED,
  );
});

test("toMemberViewBid: ANONYMOUS hides every bidder", () => {
  assert.deepEqual(visibility(memberView("ANONYMOUS")), HIDDEN);
  assert.deepEqual(
    visibility(memberView("ANONYMOUS", { isAnonymous: true })),
    HIDDEN,
  );
});

test("toMemberViewBid: PER_BID names named bids and hides anonymous ones", () => {
  assert.deepEqual(visibility(memberView("PER_BID")), NAMED);
  assert.deepEqual(
    visibility(memberView("PER_BID", { isAnonymous: true })),
    HIDDEN,
  );
});

test("toMemberViewBid: the legacy ITEM_CHOICE and unknown modes hide the bidder", () => {
  for (const mode of ["ITEM_CHOICE", "", "visible", "SOMETHING_NEW"]) {
    assert.deepEqual(visibility(memberView(mode)), HIDDEN, mode);
  }
});

test("toMemberViewBid: the item flag hides the bidder in every mode", () => {
  for (const mode of ["VISIBLE", "ANONYMOUS", "PER_BID", "ITEM_CHOICE"]) {
    assert.deepEqual(visibility(memberView(mode, {}, true)), HIDDEN, mode);
  }
});

test("toMemberViewBid: the item owner gets the same member view", () => {
  for (const mode of ["ANONYMOUS", "PER_BID"]) {
    assert.deepEqual(
      visibility(memberView(mode, { isAnonymous: true }, false, "owner")),
      HIDDEN,
      mode,
    );
  }
});

test("toMemberViewBid: the viewer's own bid is marked, and stays unnamed when hidden", () => {
  const own = { userId: VIEWER, user: { name: "Vera Viewer" } };
  assert.deepEqual(visibility(memberView("VISIBLE", own)), {
    bidderName: "Vera Viewer",
    isAnonymous: false,
    isMine: true,
  });
  assert.deepEqual(
    visibility(memberView("PER_BID", { ...own, isAnonymous: true })),
    { bidderName: null, isAnonymous: true, isMine: true },
  );
  assert.deepEqual(visibility(memberView("ANONYMOUS", own)), {
    bidderName: null,
    isAnonymous: true,
    isMine: true,
  });
});

test("toMemberViewBid: a bidder without a loaded user has no name", () => {
  assert.equal(memberView("VISIBLE", { user: null }).bidderName, null);
});
