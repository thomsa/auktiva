import test from "node:test";
import assert from "node:assert/strict";
import { runWithConcurrency } from "./bounded-concurrency";

const tick = () => new Promise((resolve) => setTimeout(resolve, 1));

test("runs every item once and never exceeds the limit", async () => {
  let running = 0;
  let peak = 0;
  const seen: number[] = [];
  const results = await runWithConcurrency(
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    3,
    async (n) => {
      running++;
      peak = Math.max(peak, running);
      seen.push(n);
      // Uneven durations so lanes finish out of order.
      for (let i = 0; i < (n % 4) + 1; i++) await tick();
      running--;
      return n * 10;
    },
  );
  assert.equal(peak, 3);
  assert.deepEqual(
    [...seen].sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
  assert.deepEqual(
    results.map((r) => (r.status === "fulfilled" ? r.value : null)),
    [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
  );
});

test("a failing item does not stop the others or reject", async () => {
  const done: string[] = [];
  const results = await runWithConcurrency(
    ["a", "reject", "throw", "b", "c"],
    2,
    (item) => {
      if (item === "throw") throw new Error("sync failure");
      return (async () => {
        await tick();
        if (item === "reject") throw new Error("async failure");
        done.push(item);
        return item;
      })();
    },
  );
  assert.deepEqual(done.sort(), ["a", "b", "c"]);
  assert.deepEqual(
    results.map((r) => r.status),
    ["fulfilled", "rejected", "rejected", "fulfilled", "fulfilled"],
  );
  assert.equal(
    ((results[2] as PromiseRejectedResult).reason as Error).message,
    "sync failure",
  );
});

test("handles no items and a limit above the item count", async () => {
  assert.deepEqual(await runWithConcurrency([], 4, async () => 1), []);
  let calls = 0;
  await runWithConcurrency([1, 2], 10, async () => {
    calls++;
  });
  assert.equal(calls, 2);
});

test("rejects a limit that is not a positive integer", async () => {
  for (const limit of [0, -1, 1.5, Number.NaN]) {
    await assert.rejects(
      runWithConcurrency([1], limit, async () => 1),
      RangeError,
    );
  }
});
