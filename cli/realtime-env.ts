/**
 * Realtime settings written by the setup wizard.
 *
 * Kept free of prompts and side effects so the wizard's .env output and the
 * Soketi container command can be tested against src/lib/realtime/config.ts.
 */

import {
  parseRealtimePort,
  parseRealtimeTLS,
} from "../src/lib/realtime/config";
import { toCspHost } from "../src/lib/realtime/csp";

export const SOKETI_LOCAL_HOST = "127.0.0.1";
export const SOKETI_CONTAINER_PORT = 6001;
export const SOKETI_IMAGE = "quay.io/soketi/soketi:latest";
export const DEFAULT_TLS_PUBLIC_PORT = "443";

export const REALTIME_ENV_KEYS = [
  "NEXT_PUBLIC_REALTIME_DRIVER",
  "NEXT_PUBLIC_SOKETI_APP_KEY",
  "NEXT_PUBLIC_SOKETI_HOST",
  "NEXT_PUBLIC_SOKETI_PORT",
  "NEXT_PUBLIC_SOKETI_USE_TLS",
  "SOKETI_APP_ID",
  "SOKETI_APP_SECRET",
  "SOKETI_HOST",
  "SOKETI_PORT",
  "SOKETI_USE_TLS",
  "NEXT_PUBLIC_PUSHER_KEY",
  "NEXT_PUBLIC_PUSHER_CLUSTER",
  "PUSHER_APP_ID",
  "PUSHER_SECRET",
] as const;

export type RealtimeEnvKey = (typeof REALTIME_ENV_KEYS)[number];
export type RealtimeEnv = Partial<Record<RealtimeEnvKey, string>>;

export type RealtimeAnswers =
  | { driver: "disabled" }
  | {
      driver: "soketi";
      appId: string;
      appKey: string;
      appSecret: string;
      /** Host port the local Soketi container is published on. */
      localPort: string;
      /** Hostname or IP address browsers connect to. */
      publicHost: string;
      publicUseTLS: boolean;
      /** Port of the TLS reverse proxy. Only used when publicUseTLS is true. */
      publicPort?: string;
      /** Auktiva's own port, when known. Neither Soketi port may reuse it. */
      appPort?: string;
    }
  | {
      driver: "pusher";
      appId: string;
      key: string;
      secret: string;
      cluster: string;
    };

// Characters that dotenv, @next/env (which expands $), Docker Compose and a
// shell would each read differently inside a double-quoted value.
const UNSAFE_ENV_VALUE = /["'`$\\\r\n]/;

export function validateEnvValue(value: string): string | true {
  return UNSAFE_ENV_VALUE.test(value)
    ? "Value cannot contain quotes, backticks, $, backslashes or line breaks"
    : true;
}

export function validatePort(value: string): string | true {
  return parseRealtimePort(value) === undefined
    ? "Please enter a valid port number (1-65535)"
    : true;
}

export function validateHost(value: string): string | true {
  const host = value.trim();
  if (!host) return "Host is required";
  if (host.includes("://")) {
    return "Enter hostname only, without http:// or https://";
  }
  // Use the app's CSP host check, so connect-src always allows this host.
  if (!toCspHost(host)) {
    return "Enter a hostname or IPv4 address only, without a port, path or wildcard";
  }
  return validateEnvValue(host);
}

/** The TLS proxy and the Docker port binding cannot share a host port. */
export function validateTlsPublicPort(
  publicPort: string,
  localPort: string,
  appPort?: string,
): string | true {
  const valid = validatePort(publicPort);
  if (valid !== true) return valid;
  const port = parseRealtimePort(publicPort);
  if (port === parseRealtimePort(localPort)) {
    return "The public TLS port must differ from the Soketi port";
  }
  if (appPort !== undefined && port === parseRealtimePort(appPort)) {
    return "The public TLS port must differ from the app port";
  }
  return true;
}

function check(name: string, result: string | true) {
  if (result !== true) throw new Error(`${name}: ${result}`);
}

function port(name: string, value: string): string {
  check(name, validatePort(value));
  return String(parseRealtimePort(value));
}

/**
 * Build the realtime variables for one wizard choice.
 *
 * For Soketi the server always publishes over plain HTTP to the local
 * container. Browsers use the public host: on the same port without TLS, or
 * through a TLS reverse proxy on a separate public port.
 */
export function buildRealtimeEnv(answers: RealtimeAnswers): RealtimeEnv {
  let env: RealtimeEnv;

  if (answers.driver === "disabled") {
    env = { NEXT_PUBLIC_REALTIME_DRIVER: "disabled" };
  } else if (answers.driver === "soketi") {
    check("Public host", validateHost(answers.publicHost));
    const localPort = port("Soketi port", answers.localPort);
    if (
      answers.appPort !== undefined &&
      parseRealtimePort(answers.appPort) === Number(localPort)
    ) {
      throw new Error("Soketi port: must be different from the app port");
    }
    let publicPort = localPort;
    if (answers.publicUseTLS) {
      const rawPublicPort = answers.publicPort ?? DEFAULT_TLS_PUBLIC_PORT;
      check(
        "Public WebSocket port",
        validateTlsPublicPort(rawPublicPort, localPort, answers.appPort),
      );
      publicPort = port("Public WebSocket port", rawPublicPort);
    }

    env = {
      NEXT_PUBLIC_REALTIME_DRIVER: "soketi",
      NEXT_PUBLIC_SOKETI_APP_KEY: answers.appKey,
      NEXT_PUBLIC_SOKETI_HOST: answers.publicHost.trim(),
      NEXT_PUBLIC_SOKETI_PORT: publicPort,
      NEXT_PUBLIC_SOKETI_USE_TLS: String(answers.publicUseTLS),
      SOKETI_APP_ID: answers.appId,
      SOKETI_APP_SECRET: answers.appSecret,
      SOKETI_HOST: SOKETI_LOCAL_HOST,
      SOKETI_PORT: localPort,
      SOKETI_USE_TLS: "false",
    };
  } else {
    env = {
      NEXT_PUBLIC_REALTIME_DRIVER: "pusher",
      NEXT_PUBLIC_PUSHER_KEY: answers.key.trim(),
      NEXT_PUBLIC_PUSHER_CLUSTER: answers.cluster.trim(),
      PUSHER_APP_ID: answers.appId.trim(),
      PUSHER_SECRET: answers.secret,
    };
  }

  for (const [key, value] of Object.entries(env)) {
    check(key, validateEnvValue(value));
  }
  return env;
}

export function formatEnvLine(key: string, value: string): string {
  check(key, validateEnvValue(value));
  return `${key}="${value}"`;
}

/** Pick the realtime variables out of a wider config object. */
export function pickRealtimeEnv(config: RealtimeEnv): RealtimeEnv {
  const env: RealtimeEnv = {};
  for (const key of REALTIME_ENV_KEYS) {
    const value = config[key];
    if (value !== undefined) env[key] = value;
  }
  return env;
}

/** The REALTIME section of the generated .env file. */
export function formatRealtimeEnvSection(config: RealtimeEnv): string {
  const env = pickRealtimeEnv(config);
  const lines = (keys: RealtimeEnvKey[]) =>
    keys
      .filter((key) => env[key] !== undefined)
      .map((key) => formatEnvLine(key, env[key]!))
      .join("\n");

  let section = `
# =============================================================================
# REALTIME
# =============================================================================
# NEXT_PUBLIC_ values are built into the app. Rebuild after changing them.
${formatEnvLine("NEXT_PUBLIC_REALTIME_DRIVER", env.NEXT_PUBLIC_REALTIME_DRIVER ?? "disabled")}
`;

  if (env.NEXT_PUBLIC_REALTIME_DRIVER === "soketi") {
    section += `
# Browser endpoint
${lines([
  "NEXT_PUBLIC_SOKETI_APP_KEY",
  "NEXT_PUBLIC_SOKETI_HOST",
  "NEXT_PUBLIC_SOKETI_PORT",
  "NEXT_PUBLIC_SOKETI_USE_TLS",
])}

# Server-only: publishes to the local Soketi container
${lines([
  "SOKETI_APP_ID",
  "SOKETI_APP_SECRET",
  "SOKETI_HOST",
  "SOKETI_PORT",
  "SOKETI_USE_TLS",
])}
`;
  } else if (env.NEXT_PUBLIC_REALTIME_DRIVER === "pusher") {
    section += `${lines(["NEXT_PUBLIC_PUSHER_KEY", "NEXT_PUBLIC_PUSHER_CLUSTER"])}

# Server-only
${lines(["PUSHER_APP_ID", "PUSHER_SECRET"])}
`;
  }

  return section;
}

/**
 * Arguments for `docker run` that start Soketi with the same app ID, key,
 * secret and local port that the wizard writes to .env.
 */
export function buildSoketiDockerRunArgs(config: RealtimeEnv): string[] {
  const env = pickRealtimeEnv(config);
  const appKey = env.NEXT_PUBLIC_SOKETI_APP_KEY;
  const appSecret = env.SOKETI_APP_SECRET;
  if (env.NEXT_PUBLIC_REALTIME_DRIVER !== "soketi" || !appKey || !appSecret) {
    throw new Error("Soketi is not configured");
  }
  const localPort = port("SOKETI_PORT", env.SOKETI_PORT ?? "");
  // Behind a TLS proxy only the proxy and the app server need the container,
  // so keep it off public interfaces. Without TLS browsers connect directly.
  const bindHost =
    parseRealtimeTLS(env.NEXT_PUBLIC_SOKETI_USE_TLS) === true
      ? `${SOKETI_LOCAL_HOST}:`
      : "";

  return [
    "run",
    "-d",
    "--name",
    "soketi",
    "--restart",
    "unless-stopped",
    "-p",
    `${bindHost}${localPort}:${SOKETI_CONTAINER_PORT}`,
    "-e",
    `SOKETI_DEFAULT_APP_ID=${env.SOKETI_APP_ID || "auktiva"}`,
    "-e",
    `SOKETI_DEFAULT_APP_KEY=${appKey}`,
    "-e",
    `SOKETI_DEFAULT_APP_SECRET=${appSecret}`,
    // Required to accept connections from outside the container.
    "-e",
    "SOKETI_DEFAULT_APP_HOST=0.0.0.0",
    SOKETI_IMAGE,
  ];
}
