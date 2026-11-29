import assert from "node:assert/strict";
import test from "node:test";
import {
  createReconnectPolicy,
  getClientConfig,
  REALTIME_RECONNECT_DELAYS_MS,
} from "./client";

test("every driver points pusher-js at both auth endpoints", () => {
  const previousEnv = process.env;
  try {
    for (const driver of ["pusher", "soketi", "disabled"]) {
      process.env = {
        NEXT_PUBLIC_REALTIME_DRIVER: driver,
        NEXT_PUBLIC_PUSHER_KEY: "key",
        NEXT_PUBLIC_SOKETI_APP_KEY: "key",
        NODE_ENV: "test",
      };
      const config = getClientConfig();
      assert.equal(config.authEndpoint, "/api/pusher/auth");
      assert.equal(config.userAuthEndpoint, "/api/pusher/user-auth");
    }
  } finally {
    process.env = previousEnv;
  }
});

function clock() {
  let time = 0;
  return {
    now: () => time,
    advance(ms: number) {
      time += ms;
    },
  };
}

test("reconnects with growing delays and then stops", () => {
  const { now } = clock();
  const policy = createReconnectPolicy({ now });

  const delays: (number | null)[] = [];
  for (let i = 0; i <= REALTIME_RECONNECT_DELAYS_MS.length; i++) {
    delays.push(policy.disconnected());
  }

  assert.deepEqual(delays, [...REALTIME_RECONNECT_DELAYS_MS, null]);
  assert.equal(policy.disconnected(), null);
});

test("a server that accepts and then closes every connection cannot loop", () => {
  const time = clock();
  const policy = createReconnectPolicy({
    delays: [10, 20],
    stableMs: 1000,
    now: time.now,
  });

  const delays: (number | null)[] = [];
  for (let i = 0; i < 4; i++) {
    policy.connected();
    time.advance(5);
    delays.push(policy.disconnected());
  }

  assert.deepEqual(delays, [10, 20, null, null]);
});

test("a connection that stayed up resets the attempts", () => {
  const time = clock();
  const policy = createReconnectPolicy({
    delays: [10, 20],
    stableMs: 1000,
    now: time.now,
  });

  assert.equal(policy.disconnected(), 10);
  assert.equal(policy.disconnected(), 20);
  assert.equal(policy.disconnected(), null);

  // The user is removed from an auction an hour later.
  policy.connected();
  time.advance(60 * 60 * 1000);
  assert.equal(policy.disconnected(), 10);
});
