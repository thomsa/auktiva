import test from "node:test";
import assert from "node:assert/strict";
import type { LadderBid } from "@/lib/ladder-bid";
import commonMessages from "../../../messages/en/common.json";
import { toTvLadderLines, toTvLadderProps } from "./tv-ladder-lines";
import type { TvItem } from "./tv-types";

const ladder = commonMessages.common.ladder;

function bid(overrides: Partial<LadderBid> & { id: string }): LadderBid {
  return {
    amount: 100,
    enteredRepresentation: null,
    currencyProfileId: null,
    createdAt: "2026-11-30T10:00:00.000Z",
    bidderName: "Lena M.",
    isAnonymous: false,
    isMine: false,
    ...overrides,
  };
}

function ladderLabel(line: LadderBid): string {
  if (line.isMine) {
    return line.isAnonymous || line.bidderName === null
      ? ladder.youAnonymous
      : ladder.you;
  }
  return line.bidderName ?? ladder.anonymous;
}

function tvItem(lastBids: LadderBid[]): TvItem {
  return {
    id: "item-1",
    name: "Hand-stitched patchwork quilt",
    currencyCode: "EUR",
    startingBid: 40,
    currentBid: lastBids[0]?.amount ?? null,
    isPublished: true,
    thumbnailUrl: null,
    currency: { symbol: "€" },
    _count: { bids: lastBids.length },
    lotNumber: 12,
    lastBidAt: lastBids[0]?.createdAt ?? null,
    lastBids,
  };
}

const ownLines = [
  bid({ id: "b3", amount: 185, bidderName: "Tamás L.", isMine: true }),
  bid({
    id: "b2",
    amount: 170,
    bidderName: null,
    isAnonymous: true,
    isMine: true,
  }),
  bid({ id: "b1", amount: 150, bidderName: "Márta K." }),
];

test("no TV ladder line is labelled You", () => {
  const labels = toTvLadderLines(ownLines).map(ladderLabel);

  for (const label of labels) {
    assert.notEqual(label, ladder.you);
    assert.notEqual(label, ladder.youAnonymous);
    assert.doesNotMatch(label, /\bYou\b/);
  }
});

test("own lines keep their member-view name", () => {
  const labels = toTvLadderLines(ownLines).map(ladderLabel);

  assert.deepEqual(labels, ["Tamás L.", ladder.anonymous, "Márta K."]);
});

test("every TV ladder line is marked as not mine", () => {
  const lines = toTvLadderLines(ownLines);

  assert.ok(lines.every((line) => line.isMine === false));
  assert.deepEqual(
    lines.map((line) => line.id),
    ["b3", "b2", "b1"],
  );
});

test("the mapping leaves the source lines untouched", () => {
  toTvLadderLines(ownLines);

  assert.equal(ownLines[0].isMine, true);
  assert.equal(ownLines[1].isMine, true);
});

test("the TV ladder passes no standing, so no Winning or Outbid stamp shows", () => {
  const props = toTvLadderProps(tvItem(ownLines));

  assert.equal(props.standing, null);
  assert.ok(props.lines.every((line) => line.isMine === false));
});

test("the TV ladder carries the lot's starting bid and currency", () => {
  const props = toTvLadderProps(tvItem([]));

  assert.deepEqual(props, {
    lines: [],
    startingBid: 40,
    currencySymbol: "€",
    currencyCode: "EUR",
    standing: null,
  });
});
