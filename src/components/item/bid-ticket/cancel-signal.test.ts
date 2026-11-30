import test from "node:test";
import assert from "node:assert/strict";
import { createCancelSignal, settleUnlessCancelled } from "./cancel-signal";

const never = new Promise<void>(() => {});

test("work that finishes settles without a cancel", async () => {
  const signal = createCancelSignal();
  let settled = false;
  await settleUnlessCancelled([Promise.resolve(1), Promise.resolve(2)], signal);
  settled = true;
  assert.equal(settled, true);
});

test("a cancel settles work that never finishes", async () => {
  const signal = createCancelSignal();
  const waiting = settleUnlessCancelled([never], signal);
  signal.cancel();
  await waiting;
  assert.ok(true);
});

test("work stays pending until it finishes or is cancelled", async () => {
  const signal = createCancelSignal();
  let settled = false;
  void settleUnlessCancelled([never], signal).then(() => {
    settled = true;
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(settled, false);
  signal.cancel();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(settled, true);
});
