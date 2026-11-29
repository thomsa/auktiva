import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import { inspect } from "node:util";
import { logger } from "../logger";

test("realtime user authentication and connection termination", async (t) => {
  const secret = "test-app-secret-reflected-by-server";
  const requests: { method?: string; path: string }[] = [];
  let responseMode: "ok" | "reject" | "hang" | "soketi-401" = "ok";
  const server = createServer((request, response) => {
    requests.push({
      method: request.method,
      path: (request.url ?? "").split("?")[0],
    });
    if (responseMode === "ok") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end("{}");
    } else if (responseMode === "reject") {
      response.writeHead(500).end(secret);
    } else if (responseMode === "soketi-401") {
      // Soketi 1.6.1 sends its signature failures with HTTP 200.
      response.writeHead(200, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          error: "The secret authentication failed",
          code: 401,
        }),
      );
    }
  });

  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  const previousEnv = process.env;
  const enabledEnv = {
    ...previousEnv,
    NEXT_PUBLIC_REALTIME_DRIVER: "soketi",
    NEXT_PUBLIC_SOKETI_APP_KEY: "test-app-key",
    NEXT_PUBLIC_SOKETI_PORT: String(address.port),
    NEXT_PUBLIC_SOKETI_USE_TLS: "false",
    SOKETI_HOST: "127.0.0.1",
    SOKETI_PORT: String(address.port),
    SOKETI_USE_TLS: "false",
    SOKETI_APP_ID: "test-app-id",
    SOKETI_APP_SECRET: secret,
  };
  t.after(() => {
    process.env = previousEnv;
  });

  const child = t.mock.method(logger, "child");
  const { authenticateUser, publish, terminateUserConnections } =
    await import("./server");
  const { Channels, Events } = await import("./events");
  const realtimeLogger = child.mock.calls[0].result;
  assert.ok(realtimeLogger);
  const error = t.mock.method(realtimeLogger, "error", () => {});
  const warn = t.mock.method(realtimeLogger, "warn", () => {});

  await t.test("does nothing when realtime is disabled", async () => {
    process.env = { ...previousEnv, NEXT_PUBLIC_REALTIME_DRIVER: "disabled" };
    await terminateUserConnections("user-1");
    assert.equal(authenticateUser("1234.5678", "user-1"), null);
    assert.equal(requests.length, 0);
    assert.equal(error.mock.callCount(), 0);
  });

  await t.test(
    "terminates the user's connections via the users API",
    async () => {
      process.env = enabledEnv;
      responseMode = "ok";
      await terminateUserConnections("user-1");
      assert.deepEqual(requests, [
        {
          method: "POST",
          path: "/apps/test-app-id/users/user-1/terminate_connections",
        },
      ]);
      assert.equal(error.mock.callCount(), 0);
    },
  );

  await t.test(
    "an error response cannot fail termination or expose the secret",
    async () => {
      process.env = enabledEnv;
      responseMode = "reject";
      requests.length = 0;
      error.mock.resetCalls();
      await terminateUserConnections("user-1");
      assert.equal(requests.length, 1);
      assert.equal(error.mock.callCount(), 1);
      const logs = inspect(error.mock.calls.map(({ arguments: args }) => args));
      assert.match(logs, /500/);
      assert.ok(!logs.includes(secret));
    },
  );

  await t.test(
    "resolves within six seconds if the server never responds",
    { timeout: 6200 },
    async () => {
      process.env = enabledEnv;
      responseMode = "hang";
      requests.length = 0;
      error.mock.resetCalls();
      const start = performance.now();
      await terminateUserConnections("user-1");
      assert.ok(performance.now() - start < 6000);
      assert.equal(requests.length, 1);
      const logs = inspect(error.mock.calls.map(({ arguments: args }) => args));
      assert.match(logs, /timed out/);
    },
  );

  await t.test(
    "an error code in a 200 body is logged as the failure it is",
    async () => {
      process.env = enabledEnv;
      responseMode = "soketi-401";
      requests.length = 0;
      error.mock.resetCalls();
      await terminateUserConnections("user-1");
      await publish(
        Channels.item("item-id", "0123456789abcdef0123456789abcdef"),
        Events.ITEM_UPDATED,
        {
          itemId: "item-id",
          auctionId: "auction-id",
          changes: {},
        },
      );
      assert.equal(requests.length, 2);
      assert.equal(error.mock.callCount(), 2);
      for (const { arguments: args } of error.mock.calls) {
        assert.deepEqual(args[0], { status: 401 });
      }
    },
  );

  await t.test("skips user ids Pusher would not accept", async () => {
    process.env = enabledEnv;
    requests.length = 0;
    warn.mock.resetCalls();
    await terminateUserConnections("a/b");
    await terminateUserConnections("");
    assert.equal(requests.length, 0);
    assert.equal(warn.mock.callCount(), 2);
  });

  await t.test("signs only the user id into the user data", () => {
    process.env = enabledEnv;
    const response = authenticateUser("1234.5678", "user-1");
    assert.ok(response);
    assert.equal(response.user_data, JSON.stringify({ id: "user-1" }));
    const signature = createHmac("sha256", secret)
      .update(`1234.5678::user::${response.user_data}`)
      .digest("hex");
    assert.equal(response.auth, `test-app-key:${signature}`);
  });

  await t.test("refuses malformed socket and user ids", () => {
    process.env = enabledEnv;
    error.mock.resetCalls();
    assert.equal(authenticateUser("not-a-socket", "user-1"), null);
    assert.equal(authenticateUser("1234.5678", "a/b"), null);
  });
});
