import test from "node:test";
import assert from "node:assert/strict";
import {
  createTornLine,
  formatBidSerial,
  stubClipPath,
  ticketClipPath,
} from "@/components/item/bid-ticket/tear-geometry";

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stubPoints(clipPath: string): Array<[number, number]> {
  return [...clipPath.matchAll(/(-?[\d.]+)% (-?[\d.]+)px/g)].map((match) => [
    Number(match[1]),
    Number(match[2]),
  ]);
}

function ticketPoints(clipPath: string, cutY: number): Array<[number, number]> {
  return [...clipPath.matchAll(/\* (-?[\d.]+)\) (-?[\d.]+)px/g)]
    .map((match): [number, number] => [
      Number((Number(match[1]) * 100).toFixed(1)),
      Number((Number(match[2]) - cutY).toFixed(1)),
    ])
    .reverse();
}

const seeds = [1, 7, 42, 2026, 987654321];

test("a torn line runs from x 0 to x 100 in steps of 2 to 5.5", () => {
  for (const seed of seeds) {
    const line = createTornLine(seededRandom(seed));
    assert.equal(line[0][0], 0, `seed ${seed}`);
    assert.equal(line[line.length - 1][0], 100, `seed ${seed}`);
    for (let index = 1; index < line.length - 1; index += 1) {
      const step = line[index][0] - line[index - 1][0];
      assert.ok(step >= 2 && step <= 5.5, `seed ${seed} step ${step}`);
    }
    const lastStep = line[line.length - 1][0] - line[line.length - 2][0];
    assert.ok(lastStep > 0 && lastStep <= 5.5, `seed ${seed}`);
  }
});

test("every point of a torn line sits between 1px and 8px", () => {
  for (const seed of seeds) {
    for (const [, y] of createTornLine(seededRandom(seed))) {
      assert.ok(y >= 1 && y <= 8, `seed ${seed} y ${y}`);
    }
  }
});

test("the same seed gives the same line", () => {
  assert.deepEqual(
    createTornLine(seededRandom(42)),
    createTornLine(seededRandom(42)),
  );
});

test("the stub and ticket clip paths share every point of the line", () => {
  const cutY = 212.5;
  for (const seed of seeds) {
    const line = createTornLine(seededRandom(seed));
    const stub = stubPoints(stubClipPath(line));
    const ticket = ticketPoints(ticketClipPath(line, cutY, 16), cutY);

    assert.equal(stub.length, line.length, `seed ${seed}`);
    assert.deepEqual(ticket, stub, `seed ${seed}`);
    assert.deepEqual(
      stub,
      line.map(([x, y]) => [Number(x.toFixed(1)), Number(y.toFixed(1))]),
    );
  }
});

test("the stub keeps the area below the line and the ticket above it", () => {
  const line = createTornLine(seededRandom(3));
  const stub = stubClipPath(line);
  const ticket = ticketClipPath(line, 100, 0);

  assert.match(stub, /^polygon\(0% 100%,.*,100% 100%\)$/);
  assert.match(ticket, /^polygon\(0 0,100% 0,100% [\d.]+px,.*,0 [\d.]+px\)$/);
  assert.ok(
    ticket.endsWith(`,0 ${(100 + line[0][1]).toFixed(1)}px)`),
    "the left edge meets the line's first point",
  );
  assert.ok(
    ticket.includes(
      `100% 0,100% ${(100 + line[line.length - 1][1]).toFixed(1)}px,`,
    ),
    "the right edge meets the line's last point",
  );
});

test("the serial is the next bid's number padded to three digits", () => {
  assert.equal(formatBidSerial(0), "001");
  assert.equal(formatBidSerial(12), "013");
  assert.equal(formatBidSerial(998), "999");
  assert.equal(formatBidSerial(1203), "1204");
});
