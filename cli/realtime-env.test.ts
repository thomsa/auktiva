import assert from "node:assert/strict";
import test from "node:test";
import { parse } from "dotenv";
import { getClientConfig } from "../src/lib/realtime/client";
import { getRealtimeConfig } from "../src/lib/realtime/config";
import { buildConnectSrc } from "../src/lib/realtime/csp";
import {
  SOKETI_IMAGE,
  buildRealtimeEnv,
  buildSoketiDockerRun,
  describeCommandError,
  formatEnvLine,
  formatRealtimeEnvSection,
  formatSoketiManualCommand,
  redactSecrets,
  validateHost,
  validateSoketiPort,
  validateTlsPublicPort,
  type RealtimeAnswers,
} from "./realtime-env";

const soketi = {
  driver: "soketi",
  appId: "auktiva",
  appKey: "0123456789abcdef0123456789abcdef",
  appSecret: "fedcba9876543210fedcba9876543210",
  localPort: "6001",
  publicHost: "auction.example.test",
  publicUseTLS: false,
} satisfies RealtimeAnswers;

/** Write the section, parse it like dotenv does, and return the variables. */
function roundTrip(answers: RealtimeAnswers) {
  return parse(formatRealtimeEnvSection(buildRealtimeEnv(answers)));
}

function clientConfigFor(env: Record<string, string>) {
  const previousEnv = process.env;
  process.env = { ...env, NODE_ENV: "test" };
  try {
    return getClientConfig();
  } finally {
    process.env = previousEnv;
  }
}

test("disabled writes an explicit driver so the app does not warn", (t) => {
  const warn = t.mock.method(process, "emitWarning", () => {});
  const env = roundTrip({ driver: "disabled" });

  assert.deepEqual(env, { NEXT_PUBLIC_REALTIME_DRIVER: "disabled" });
  assert.equal(getRealtimeConfig(env).driver, "disabled");
  assert.equal(clientConfigFor(env).driver, "disabled");
  assert.equal(warn.mock.callCount(), 0);
});

test("soketi without TLS uses the local port for browsers and the server", () => {
  const env = roundTrip(soketi);

  assert.deepEqual(env, {
    NEXT_PUBLIC_REALTIME_DRIVER: "soketi",
    NEXT_PUBLIC_SOKETI_APP_KEY: soketi.appKey,
    NEXT_PUBLIC_SOKETI_HOST: "auction.example.test",
    NEXT_PUBLIC_SOKETI_PORT: "6001",
    NEXT_PUBLIC_SOKETI_USE_TLS: "false",
    SOKETI_APP_ID: "auktiva",
    SOKETI_APP_SECRET: soketi.appSecret,
    SOKETI_HOST: "127.0.0.1",
    SOKETI_PORT: "6001",
    SOKETI_USE_TLS: "false",
  });

  assert.deepEqual(getRealtimeConfig(env), {
    driver: "soketi",
    appId: "auktiva",
    key: soketi.appKey,
    secret: soketi.appSecret,
    cluster: "default",
    host: "127.0.0.1",
    port: 6001,
    useTLS: false,
  });

  const client = clientConfigFor(env);
  assert.equal(client.key, soketi.appKey);
  assert.equal(client.wsHost, "auction.example.test");
  assert.equal(client.wsPort, 6001);
  assert.equal(client.forceTLS, false);
  assert.match(buildConnectSrc(env), / ws:\/\/auction\.example\.test:6001$/);
});

test("soketi with TLS sends browsers to the proxy port and the server to the local container", () => {
  for (const [publicPort, expected] of [
    [undefined, 443],
    ["8443", 8443],
  ] as const) {
    const env = roundTrip({
      ...soketi,
      localPort: "6002",
      publicUseTLS: true,
      publicPort,
    });

    assert.equal(env.NEXT_PUBLIC_SOKETI_PORT, String(expected));
    assert.equal(env.NEXT_PUBLIC_SOKETI_USE_TLS, "true");
    assert.equal(env.SOKETI_PORT, "6002");
    assert.equal(env.SOKETI_USE_TLS, "false");

    const server = getRealtimeConfig(env);
    assert.equal(server.host, "127.0.0.1");
    assert.equal(server.port, 6002);
    assert.equal(server.useTLS, false);

    const client = clientConfigFor(env);
    assert.equal(client.wsHost, "auction.example.test");
    assert.equal(client.wssPort, expected);
    assert.equal(client.wsPort, undefined);
    assert.equal(client.forceTLS, true);
    assert.match(
      buildConnectSrc(env),
      new RegExp(` wss://auction\\.example\\.test:${expected}`),
    );
  }
});

test("a public port is ignored without TLS", () => {
  const env = buildRealtimeEnv({ ...soketi, publicPort: "443" });
  assert.equal(env.NEXT_PUBLIC_SOKETI_PORT, "6001");
});

test("pusher writes the keys the app reads", () => {
  const env = roundTrip({
    driver: "pusher",
    appId: " 123456 ",
    key: "public-key",
    secret: "pusher-secret",
    cluster: "us2",
  });

  assert.deepEqual(env, {
    NEXT_PUBLIC_REALTIME_DRIVER: "pusher",
    NEXT_PUBLIC_PUSHER_KEY: "public-key",
    NEXT_PUBLIC_PUSHER_CLUSTER: "us2",
    PUSHER_APP_ID: "123456",
    PUSHER_SECRET: "pusher-secret",
  });
  assert.deepEqual(getRealtimeConfig(env), {
    driver: "pusher",
    appId: "123456",
    key: "public-key",
    secret: "pusher-secret",
    cluster: "us2",
    useTLS: true,
  });
  assert.equal(clientConfigFor(env).cluster, "us2");
});

test("no dead or duplicate realtime variables are written", () => {
  for (const answers of [
    soketi,
    { ...soketi, publicUseTLS: true },
  ] satisfies RealtimeAnswers[]) {
    const text = formatRealtimeEnvSection(buildRealtimeEnv(answers));
    assert.doesNotMatch(text, /^REALTIME_DRIVER=/m);
    assert.doesNotMatch(text, /^SOKETI_APP_KEY=/m);
    assert.doesNotMatch(text, /undefined/);
    const keys = text.match(/^[A-Z_]+(?==)/gm) ?? [];
    assert.equal(new Set(keys).size, keys.length);
  }
});

test("values are double-quoted and unsafe characters are rejected", () => {
  assert.equal(formatEnvLine("KEY", "a b#c"), 'KEY="a b#c"');
  assert.deepEqual(parse(formatEnvLine("KEY", "a b#c")), { KEY: "a b#c" });

  for (const value of ['a"b', "a'b", "a`b", "a$b", "a\\b", "a\nb", "a\rb"]) {
    assert.throws(() => formatEnvLine("KEY", value), /KEY/);
    assert.throws(
      () =>
        buildRealtimeEnv({
          driver: "pusher",
          appId: "1",
          key: "k",
          secret: value,
          cluster: "eu",
        }),
      /PUSHER_SECRET/,
    );
  }
});

test("hosts and ports are validated as the app parses them", () => {
  for (const host of [
    "https://push.example.test",
    "push.example.test:443",
    "push.example.test/ws",
    "my_host.example.test",
    "a..b",
    "*",
    "*.example.test",
    "a;b",
    "a,b",
    "",
  ]) {
    assert.notEqual(validateHost(host), true, host);
    assert.throws(() => buildRealtimeEnv({ ...soketi, publicHost: host }));
  }

  for (const host of [
    " push.example.test ",
    "auktió.hu",
    "192.168.1.50",
    "localhost",
    "push.example.test.",
  ]) {
    assert.equal(validateHost(host), true, host);
    const env = buildRealtimeEnv({ ...soketi, publicHost: host });
    // Every accepted host must make it into connect-src.
    assert.notEqual(
      buildConnectSrc(env),
      buildConnectSrc({ NEXT_PUBLIC_REALTIME_DRIVER: "disabled" }),
      host,
    );
  }

  for (const port of ["0", "65536", "60x1", ""]) {
    assert.throws(() => buildRealtimeEnv({ ...soketi, localPort: port }));
    assert.throws(() =>
      buildRealtimeEnv({ ...soketi, publicUseTLS: true, publicPort: port }),
    );
  }
});

test("neither Soketi port can reuse the app port", () => {
  assert.notEqual(validateTlsPublicPort("3000", "6001", "3000"), true);
  assert.equal(validateTlsPublicPort("443", "6001", "3000"), true);
  assert.equal(validateTlsPublicPort("3000", "6001"), true);
  assert.throws(
    () =>
      buildRealtimeEnv({
        ...soketi,
        publicUseTLS: true,
        publicPort: "3000",
        appPort: "3000",
      }),
    /app port/,
  );
  assert.throws(
    () => buildRealtimeEnv({ ...soketi, localPort: "3000", appPort: "3000" }),
    /app port/,
  );
  assert.equal(
    buildRealtimeEnv({ ...soketi, publicUseTLS: true, appPort: "3000" })
      .NEXT_PUBLIC_SOKETI_PORT,
    "443",
  );
});

test("the TLS public port cannot be the local Soketi port", () => {
  assert.notEqual(validateTlsPublicPort("6001", "6001"), true);
  assert.notEqual(validateTlsPublicPort(" 6001", "6001 "), true);
  assert.equal(validateTlsPublicPort("443", "6001"), true);
  assert.throws(
    () =>
      buildRealtimeEnv({ ...soketi, publicUseTLS: true, publicPort: "6001" }),
    /Public WebSocket port/,
  );
  assert.throws(() =>
    buildRealtimeEnv({
      ...soketi,
      localPort: "443",
      publicUseTLS: true,
    }),
  );
});

test("the Soketi port is compared with the app port as a number", () => {
  for (const [soketiPort, appPort] of [
    ["3000", "3000"],
    [" 3000", "3000"],
    ["03000", "3000"],
    ["3000", " 3000 "],
  ]) {
    assert.match(
      String(validateSoketiPort(soketiPort, appPort)),
      /app port/,
      `${soketiPort} vs ${appPort}`,
    );
    assert.throws(
      () => buildRealtimeEnv({ ...soketi, localPort: soketiPort, appPort }),
      /app port/,
    );
  }
  assert.equal(validateSoketiPort("6001", "3000"), true);
  assert.equal(validateSoketiPort("6001"), true);
  assert.notEqual(validateSoketiPort("60x1", "3000"), true);
  assert.notEqual(validateSoketiPort("0", "3000"), true);
});

function publishedPort(args: string[]) {
  return args[args.indexOf("-p") + 1];
}

/** The values passed with `-e`. */
function containerEnv(args: string[]) {
  return args.filter((_, i) => args[i - 1] === "-e");
}

test("the Soketi image is pinned by version and digest", () => {
  assert.match(
    SOKETI_IMAGE,
    /^quay\.io\/soketi\/soketi:\d+\.\d+\.\d+-[\w-]+@sha256:[0-9a-f]{64}$/,
  );
  assert.doesNotMatch(SOKETI_IMAGE, /latest/);
  const { args } = buildSoketiDockerRun(roundTrip(soketi));
  assert.equal(args.at(-1), SOKETI_IMAGE);
});

test("the Soketi container gets the same key, secret and port as .env", () => {
  const env = roundTrip({ ...soketi, localPort: "6002" });
  const run = buildSoketiDockerRun(env);
  const vars = containerEnv(run.args);

  assert.ok(vars.includes("SOKETI_DEFAULT_APP_ID=auktiva"));
  assert.ok(vars.includes(`SOKETI_DEFAULT_APP_KEY=${soketi.appKey}`));
  // `-e NAME` makes Docker copy the secret from its own environment.
  assert.ok(vars.includes("SOKETI_DEFAULT_APP_SECRET"));
  assert.deepEqual(run.env, { SOKETI_DEFAULT_APP_SECRET: soketi.appSecret });
  // Soketi 1.6.1 reads SOKETI_HOST; SOKETI_DEFAULT_APP_HOST does not exist.
  assert.ok(vars.includes("SOKETI_HOST=0.0.0.0"));
  assert.ok(!vars.some((v) => v.startsWith("SOKETI_DEFAULT_APP_HOST")));
  // Soketi ignores pusher:signin unless user authentication is enabled.
  assert.ok(vars.includes("SOKETI_DEFAULT_APP_USER_AUTHENTICATION=true"));
  assert.ok(!run.args.some((arg) => arg.includes("undefined")));

  assert.throws(() =>
    buildSoketiDockerRun(buildRealtimeEnv({ driver: "disabled" })),
  );
});

test("the secret never appears in the docker arguments", () => {
  for (const answers of [
    soketi,
    { ...soketi, publicUseTLS: true },
  ] satisfies RealtimeAnswers[]) {
    for (const lanAccess of [false, true]) {
      const { args } = buildSoketiDockerRun(roundTrip(answers), { lanAccess });
      assert.ok(!args.join(" ").includes(soketi.appSecret));
    }
  }
});

test("without TLS the Soketi port stays on loopback unless LAN access is chosen", () => {
  const env = roundTrip({ ...soketi, localPort: "6002" });
  assert.equal(
    publishedPort(buildSoketiDockerRun(env).args),
    "127.0.0.1:6002:6001",
  );
  assert.equal(
    publishedPort(buildSoketiDockerRun(env, { lanAccess: false }).args),
    "127.0.0.1:6002:6001",
  );
  assert.equal(
    publishedPort(buildSoketiDockerRun(env, { lanAccess: true }).args),
    "0.0.0.0:6002:6001",
  );
});

test("behind a TLS proxy the Soketi container listens on loopback only", () => {
  const env = roundTrip({ ...soketi, localPort: "6002", publicUseTLS: true });
  for (const lanAccess of [undefined, false, true]) {
    assert.equal(
      publishedPort(buildSoketiDockerRun(env, { lanAccess }).args),
      "127.0.0.1:6002:6001",
    );
  }
});

test("a failed docker run is reported without the secret", () => {
  const secret = soketi.appSecret;
  // The shape of an execFileSync error: the command and stderr are included.
  const error = Object.assign(
    new Error(
      `Command failed: docker run -e SOKETI_DEFAULT_APP_SECRET=${secret} image\ndocker: Error response from daemon: port is already allocated.`,
    ),
    {
      cmd: `docker run -e SOKETI_DEFAULT_APP_SECRET=${secret} image`,
      stderr: Buffer.from(`warning: ${secret} rejected\n`),
    },
  );

  const text = describeCommandError(error, [secret]);
  assert.ok(!text.includes(secret));
  assert.match(text, /SOKETI_DEFAULT_APP_SECRET=\[redacted\]/);
  assert.match(text, /port is already allocated/);
  assert.match(text, /warning: \[redacted\] rejected/);

  assert.equal(
    describeCommandError("plain failure", [secret]),
    "plain failure",
  );
  assert.equal(redactSecrets("abc", [undefined, ""]), "abc");
  assert.equal(
    redactSecrets("x-abcd-abc", ["abc", "abcd"]),
    "x-[redacted]-[redacted]",
  );
});

test("the manual start command does not print the secret", () => {
  const lines = formatSoketiManualCommand(
    buildSoketiDockerRun(roundTrip(soketi)),
  );

  assert.ok(!lines.join("\n").includes(soketi.appSecret));
  assert.match(lines[0], /^export SOKETI_DEFAULT_APP_SECRET=/);
  assert.match(lines[1], /^docker run .* -e SOKETI_DEFAULT_APP_SECRET /);
  assert.ok(lines[1].includes("127.0.0.1:6001:6001"));
});
