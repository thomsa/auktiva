import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import Pusher from "pusher";
import {
  assertNoErrorBody,
  errorCodeFromBody,
  ProviderBodyError,
} from "./provider-response";

test("finds an error code of 400 or more in a JSON body", () => {
  assert.equal(
    errorCodeFromBody(
      '{"error":"The secret authentication failed","code":401}',
    ),
    401,
  );
  assert.equal(errorCodeFromBody('{"code":429}'), 429);
});

test("passes success bodies and anything that is not an error code", () => {
  for (const text of [
    "{}",
    '{"ok":true}',
    '{"code":200}',
    '{"code":"401"}',
    "null",
    "[401]",
    "401",
    "",
    "not json",
  ]) {
    assert.equal(errorCodeFromBody(text), null, text);
  }
});

test("ignores responses without a readable text body", async () => {
  for (const response of [
    undefined,
    null,
    "text",
    {},
    { text: "not a function" },
    {
      text: async () => {
        throw new Error("stream failed");
      },
    },
  ]) {
    await assertNoErrorBody(response);
  }
});

test("a Soketi-style 200 with an error code fails without echoing the body", async (t) => {
  const reflected = "body-text-that-must-not-be-echoed";
  let body = JSON.stringify({ error: reflected, code: 401 });
  const server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(body);
  });
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  const pusher = new Pusher({
    appId: "app",
    key: "key",
    secret: "secret",
    host: "127.0.0.1",
    port: String(address.port),
    useTLS: false,
  });

  const error = await assertNoErrorBody(
    await pusher.trigger("private-item-x", "bid:new", {}),
  ).then(
    () => assert.fail("expected a ProviderBodyError"),
    (reason: unknown) => reason,
  );
  assert.ok(error instanceof ProviderBodyError);
  assert.equal(error.status, 401);
  assert.ok(!error.message.includes(reflected));

  body = "{}";
  await assertNoErrorBody(
    await pusher.trigger("private-item-x", "bid:new", {}),
  );
});
