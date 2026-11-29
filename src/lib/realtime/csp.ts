import { domainToASCII } from "node:url";
import { getPublicSoketiEndpoint, parseRealtimeDriver } from "./config";

/**
 * connect-src sources every build allows. `https:` stays: see "Content
 * Security Policy" in docs/content/developers/realtime.mdx for the inventory
 * of browser connections it still covers.
 */
const BASE_CONNECT_SRC =
  "connect-src 'self' https://www.google.com https: wss://*.pusher.com";

/** Local realtime servers on any port, allowed in development builds only. */
const LOCAL_CONNECT_SRC =
  "ws://127.0.0.1:* wss://127.0.0.1:* ws://localhost:* wss://localhost:*";

const CSP_HOST_NAME = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.?$/i;

/**
 * The ASCII form of a public realtime host that connect-src can allow, or
 * undefined when the host cannot be used as a CSP host source.
 */
export function toCspHost(rawHost: string | undefined): string | undefined {
  const host = rawHost?.trim();
  if (!host || /[\s/:\\?#@%]/u.test(host)) return undefined;

  const asciiHost = domainToASCII(host);
  return CSP_HOST_NAME.test(asciiHost) ? asciiHost : undefined;
}

/**
 * The connect-src directive for the app's CSP header.
 *
 * Production builds (`NODE_ENV=production`, set by `next build`, where
 * next.config.ts assembles the header) drop the localhost wildcards. The
 * configured self-hosted realtime origin is always allowed, including the
 * client's default 127.0.0.1 endpoint when NEXT_PUBLIC_SOKETI_HOST is unset.
 */
export function buildConnectSrc(env: Partial<NodeJS.ProcessEnv> = process.env) {
  const base =
    env.NODE_ENV === "production"
      ? BASE_CONNECT_SRC
      : `${BASE_CONNECT_SRC} ${LOCAL_CONNECT_SRC}`;

  if (parseRealtimeDriver(env.NEXT_PUBLIC_REALTIME_DRIVER) !== "soketi") {
    return base;
  }

  const { host, port, useTLS } = getPublicSoketiEndpoint(
    env.NEXT_PUBLIC_SOKETI_HOST,
    env.NEXT_PUBLIC_SOKETI_PORT,
    env.NEXT_PUBLIC_SOKETI_USE_TLS,
  );
  const asciiHost = toCspHost(host);
  if (!asciiHost) return base;

  const origin = `${useTLS ? "wss" : "ws"}://${asciiHost}`;
  const defaultTlsOrigin = useTLS && port === 443 ? ` ${origin}` : "";
  return `${base} ${origin}:${port}${defaultTlsOrigin}`;
}
