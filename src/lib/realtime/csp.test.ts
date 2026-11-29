import assert from "node:assert/strict";
import { test } from "node:test";
import { buildConnectSrc, toCspHost } from "./csp";

const productionConnectSrc =
  "connect-src 'self' https://www.google.com https: wss://*.pusher.com";
const previousConnectSrc = `${productionConnectSrc} ws://127.0.0.1:* wss://127.0.0.1:* ws://localhost:* wss://localhost:*`;

const selfHosted = {
  NEXT_PUBLIC_REALTIME_DRIVER: " Soketi ",
  NEXT_PUBLIC_SOKETI_HOST: "push.example.org",
};

test("allows the self-hosted TLS origin with and without the default port", () => {
  const directive = buildConnectSrc({
    ...selfHosted,
    NEXT_PUBLIC_SOKETI_PORT: "443",
    NEXT_PUBLIC_SOKETI_USE_TLS: "true",
  });

  assert.equal(
    directive,
    `${previousConnectSrc} wss://push.example.org:443 wss://push.example.org`,
  );
});

test("allows a self-hosted TLS origin on a custom port", () => {
  const directive = buildConnectSrc({
    ...selfHosted,
    NEXT_PUBLIC_SOKETI_PORT: "8443",
    NEXT_PUBLIC_SOKETI_USE_TLS: "true",
  });

  assert.equal(directive, `${previousConnectSrc} wss://push.example.org:8443`);
});

test("uses the plain WebSocket scheme and default public port without TLS", () => {
  assert.equal(
    buildConnectSrc(selfHosted),
    `${previousConnectSrc} ws://push.example.org:6001`,
  );
});

test("preserves connect-src for other drivers", () => {
  for (const driver of [undefined, "disabled", " Pusher ", "unknown"]) {
    assert.equal(
      buildConnectSrc({ ...selfHosted, NEXT_PUBLIC_REALTIME_DRIVER: driver }),
      previousConnectSrc,
    );
  }
});

test("allows the client's default endpoint when the public host is unset", () => {
  assert.equal(
    buildConnectSrc({ NEXT_PUBLIC_REALTIME_DRIVER: "soketi" }),
    `${previousConnectSrc} ws://127.0.0.1:6001`,
  );
});

test("production builds drop the localhost wildcards", () => {
  for (const driver of [undefined, " Pusher "]) {
    assert.equal(
      buildConnectSrc({
        NODE_ENV: "production",
        NEXT_PUBLIC_REALTIME_DRIVER: driver,
      }),
      productionConnectSrc,
    );
  }

  const directive = buildConnectSrc({
    ...selfHosted,
    NODE_ENV: "production",
    NEXT_PUBLIC_SOKETI_PORT: "443",
    NEXT_PUBLIC_SOKETI_USE_TLS: "true",
  });
  assert.equal(
    directive,
    `${productionConnectSrc} wss://push.example.org:443 wss://push.example.org`,
  );
  assert.doesNotMatch(directive, /localhost|127\.0\.0\.1/);
});

test("production keeps an explicitly configured local realtime origin", () => {
  assert.equal(
    buildConnectSrc({
      NODE_ENV: "production",
      NEXT_PUBLIC_REALTIME_DRIVER: "soketi",
      NEXT_PUBLIC_SOKETI_HOST: "localhost",
    }),
    `${productionConnectSrc} ws://localhost:6001`,
  );
  assert.equal(
    buildConnectSrc({
      NODE_ENV: "production",
      NEXT_PUBLIC_REALTIME_DRIVER: "soketi",
    }),
    `${productionConnectSrc} ws://127.0.0.1:6001`,
  );
});

test("development and test builds keep the localhost wildcards", () => {
  for (const NODE_ENV of ["development", "test", undefined] as const) {
    assert.equal(buildConnectSrc({ NODE_ENV }), previousConnectSrc);
  }
});

test("does not treat malformed hosts as CSP source expressions", () => {
  for (const host of [
    "push.example.org *",
    "push.example.org; script-src *",
    "push.example.org:6001",
    "https://push.example.org",
    "[::1]",
  ]) {
    assert.equal(
      buildConnectSrc({ ...selfHosted, NEXT_PUBLIC_SOKETI_HOST: host }),
      previousConnectSrc,
    );
  }
});

test("normalizes internationalized host names to ASCII for CSP", () => {
  assert.equal(
    buildConnectSrc({
      ...selfHosted,
      NEXT_PUBLIC_SOKETI_HOST: "bücher.example.org",
    }),
    `${previousConnectSrc} ws://xn--bcher-kva.example.org:6001`,
  );
});

test("the shared host check returns the ASCII host connect-src uses", () => {
  assert.equal(toCspHost(" bücher.example.org "), "xn--bcher-kva.example.org");
  assert.equal(toCspHost("192.168.1.50"), "192.168.1.50");
  assert.equal(toCspHost("push.example.test."), "push.example.test.");
  for (const host of [undefined, "", "a_b.test", "*.example.test", "a;b"]) {
    assert.equal(toCspHost(host), undefined);
  }
});
