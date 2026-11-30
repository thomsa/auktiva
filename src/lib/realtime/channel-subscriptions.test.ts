import test from "node:test";
import assert from "node:assert/strict";
import { createChannelSubscriptions } from "@/lib/realtime/channel-subscriptions";

function setup() {
  const opened: string[] = [];
  const closed: string[] = [];
  const deferred: Array<() => void> = [];
  const subscriptions = createChannelSubscriptions({
    open: (name) => opened.push(name),
    close: (name) => closed.push(name),
    defer: (task) => deferred.push(task),
  });
  const runDeferred = () => deferred.splice(0).forEach((task) => task());
  return { subscriptions, opened, closed, runDeferred };
}

test("a channel is closed once its last holder lets go", () => {
  const { subscriptions, closed, runDeferred } = setup();
  const releasePage = subscriptions.hold("private-item-a-key");
  const releaseDiscussion = subscriptions.hold("private-item-a-key");

  releasePage();
  runDeferred();
  assert.deepEqual(closed, []);

  releaseDiscussion();
  runDeferred();
  assert.deepEqual(closed, ["private-item-a-key"]);
  assert.equal(subscriptions.holderCount("private-item-a-key"), 0);
});

test("moving to another item closes the previous item's channel only", () => {
  const { subscriptions, opened, closed, runDeferred } = setup();
  const releaseA = subscriptions.hold("private-item-a-key");

  releaseA();
  subscriptions.hold("private-item-b-key");
  runDeferred();

  assert.deepEqual(opened, ["private-item-a-key", "private-item-b-key"]);
  assert.deepEqual(closed, ["private-item-a-key"]);
});

test("a channel held again before the deferred close stays open", () => {
  const { subscriptions, closed, runDeferred } = setup();
  const release = subscriptions.hold("private-item-a-key");

  release();
  subscriptions.hold("private-item-a-key");
  runDeferred();

  assert.deepEqual(closed, []);
  assert.equal(subscriptions.holderCount("private-item-a-key"), 1);
});

test("releasing the same hold twice counts once", () => {
  const { subscriptions, closed, runDeferred } = setup();
  const releaseFirst = subscriptions.hold("private-item-a-key");
  subscriptions.hold("private-item-a-key");

  releaseFirst();
  releaseFirst();
  runDeferred();

  assert.deepEqual(closed, []);
  assert.equal(subscriptions.holderCount("private-item-a-key"), 1);
});
