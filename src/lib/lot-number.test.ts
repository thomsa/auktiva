import test from "node:test";
import assert from "node:assert/strict";
import {
  assignLotNumbers,
  formatLotNumber,
  type LotNumberCandidate,
} from "@/lib/lot-number";

const at = (minute: number) => new Date(Date.UTC(2026, 10, 1, 12, minute));

const published = (
  id: string,
  announcedMinute: number | null,
  createdMinute: number,
): LotNumberCandidate => ({
  id,
  isPublished: true,
  announcedAt: announcedMinute === null ? null : at(announcedMinute),
  createdAt: at(createdMinute),
});

test("numbers published lots from 1 in publication order", () => {
  const lots = assignLotNumbers([
    published("c", 30, 1),
    published("a", 10, 3),
    published("b", 20, 2),
  ]);

  assert.deepEqual([lots.get("a"), lots.get("b"), lots.get("c")], [1, 2, 3]);
});

test("falls back to createdAt when announcedAt is null", () => {
  const lots = assignLotNumbers([
    published("late", 40, 1),
    published("legacy", null, 15),
  ]);

  assert.equal(lots.get("legacy"), 1);
  assert.equal(lots.get("late"), 2);
});

test("breaks publication-time ties by id", () => {
  const lots = assignLotNumbers([
    published("item-b", 10, 10),
    published("item-a", 10, 10),
  ]);

  assert.equal(lots.get("item-a"), 1);
  assert.equal(lots.get("item-b"), 2);
});

test("drafts get null and take no number", () => {
  const lots = assignLotNumbers([
    published("first", 10, 10),
    { id: "draft", isPublished: false, announcedAt: null, createdAt: at(5) },
    published("second", 20, 20),
  ]);

  assert.equal(lots.get("draft"), null);
  assert.equal(lots.get("first"), 1);
  assert.equal(lots.get("second"), 2);
});

test("accepts ISO strings as well as dates", () => {
  const lots = assignLotNumbers([
    {
      id: "b",
      isPublished: true,
      announcedAt: at(20).toISOString(),
      createdAt: at(1).toISOString(),
    },
    {
      id: "a",
      isPublished: true,
      announcedAt: null,
      createdAt: at(5).toISOString(),
    },
  ]);

  assert.equal(lots.get("a"), 1);
  assert.equal(lots.get("b"), 2);
});

test("pads lot numbers to two digits and prints 100 and up plainly", () => {
  assert.equal(formatLotNumber(7), "07");
  assert.equal(formatLotNumber(12), "12");
  assert.equal(formatLotNumber(100), "100");
});
