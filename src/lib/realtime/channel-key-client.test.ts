import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchAuctionChannelKey,
  realtimeChannelsUrl,
} from "./channel-key-client";

const KEY = "AbCdEfGhIjKlMnOpQrStUvWxYz012-_9";

function stubFetch(status: number, body: unknown): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    assert.equal(String(input), "/api/auctions/a%2F1/realtime-channels");
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
}

test("the endpoint is per auction and encodes the id", () => {
  assert.equal(
    realtimeChannelsUrl("a/1"),
    "/api/auctions/a%2F1/realtime-channels",
  );
});

test("a member gets the current key", async () => {
  assert.deepEqual(
    await fetchAuctionChannelKey("a/1", stubFetch(200, { channelKey: KEY })),
    { kind: "key", channelKey: KEY },
  );
});

test("a 403 means the viewer lost access", async () => {
  assert.deepEqual(
    await fetchAuctionChannelKey("a/1", stubFetch(403, { message: "no" })),
    { kind: "access-lost" },
  );
});

test("other failures and malformed keys keep the current key", async () => {
  for (const [status, body] of [
    [401, {}],
    [404, {}],
    [500, {}],
    [200, { channelKey: "short" }],
    [200, { channelKey: `${KEY.slice(1)}.` }],
    [200, {}],
    [200, null],
  ] as const) {
    assert.deepEqual(
      await fetchAuctionChannelKey("a/1", stubFetch(status, body)),
      { kind: "unavailable" },
      `${status} ${JSON.stringify(body)}`,
    );
  }
  const offline = (async () => {
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  assert.deepEqual(await fetchAuctionChannelKey("a/1", offline), {
    kind: "unavailable",
  });
});
