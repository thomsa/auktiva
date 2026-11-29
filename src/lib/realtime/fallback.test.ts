import assert from "node:assert/strict";
import test from "node:test";
import {
  AUCTION_LIVE_REFRESH_INTERVAL,
  resolveAuctionPageRefresh,
  resolveRealtimeSWRConfig,
} from "./fallback";

test("a connected realtime client disables polling and automatic revalidation", () => {
  assert.deepEqual(
    resolveRealtimeSWRConfig({
      isEnabled: true,
      isConnected: true,
      baseInterval: 2000,
    }),
    {
      refreshInterval: 0,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
    },
  );
});

test("a disconnected realtime client polls at the base interval", () => {
  assert.deepEqual(
    resolveRealtimeSWRConfig({
      isEnabled: true,
      isConnected: false,
      baseInterval: 2000,
    }),
    {
      refreshInterval: 2000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: true,
    },
  );
});

test("disabling realtime preserves the existing polling and revalidation defaults", () => {
  assert.deepEqual(
    resolveRealtimeSWRConfig({
      isEnabled: false,
      isConnected: false,
      baseInterval: 2000,
    }),
    {
      refreshInterval: 2000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: false,
    },
  );
});

test("a page that requests no polling stays paused during a realtime outage", () => {
  assert.equal(
    resolveRealtimeSWRConfig({
      isEnabled: true,
      isConnected: false,
      baseInterval: 0,
    }).refreshInterval,
    0,
  );
});

const AUCTION_POLL_INTERVAL = 5000;

test("the auction page polls every 5 s with focus revalidation when realtime is disabled", () => {
  assert.deepEqual(
    resolveAuctionPageRefresh(
      { isEnabled: false, isConnected: false },
      AUCTION_POLL_INTERVAL,
    ),
    {
      refreshInterval: 5000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: false,
    },
  );
});

test("the auction page polls every 5 s while realtime is enabled but disconnected", () => {
  assert.deepEqual(
    resolveAuctionPageRefresh(
      { isEnabled: true, isConnected: false },
      AUCTION_POLL_INTERVAL,
    ),
    {
      refreshInterval: 5000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: true,
    },
  );
});

test("a connected auction page keeps a 30 s safety net without focus revalidation", () => {
  assert.equal(AUCTION_LIVE_REFRESH_INTERVAL, 30000);
  assert.deepEqual(
    resolveAuctionPageRefresh(
      { isEnabled: true, isConnected: true },
      AUCTION_POLL_INTERVAL,
    ),
    {
      refreshInterval: 30000,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
    },
  );
});

test("a hidden auction page stops polling whether or not it is live", () => {
  for (const isConnected of [true, false]) {
    assert.equal(
      resolveAuctionPageRefresh(
        { isEnabled: true, isConnected, isHidden: true },
        AUCTION_POLL_INTERVAL,
      ).refreshInterval,
      0,
    );
  }
  assert.equal(
    resolveAuctionPageRefresh(
      { isEnabled: false, isConnected: false, isHidden: true },
      AUCTION_POLL_INTERVAL,
    ).refreshInterval,
    0,
  );
});
