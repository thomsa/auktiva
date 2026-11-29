import { domainToASCII } from "node:url";
import { getPublicSoketiEndpoint, parseRealtimeDriver } from "./config";

const DEFAULT_CONNECT_SRC =
  "connect-src 'self' https://www.google.com https: ws://127.0.0.1:* wss://127.0.0.1:* ws://localhost:* wss://localhost:* wss://*.pusher.com";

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

export function buildConnectSrc(env: Partial<NodeJS.ProcessEnv> = process.env) {
  const asciiHost = toCspHost(env.NEXT_PUBLIC_SOKETI_HOST);
  if (
    parseRealtimeDriver(env.NEXT_PUBLIC_REALTIME_DRIVER) !== "soketi" ||
    !asciiHost
  ) {
    return DEFAULT_CONNECT_SRC;
  }

  const { port, useTLS } = getPublicSoketiEndpoint(
    env.NEXT_PUBLIC_SOKETI_HOST,
    env.NEXT_PUBLIC_SOKETI_PORT,
    env.NEXT_PUBLIC_SOKETI_USE_TLS,
  );

  const origin = `${useTLS ? "wss" : "ws"}://${asciiHost}`;
  const defaultTlsOrigin = useTLS && port === 443 ? ` ${origin}` : "";
  return `${DEFAULT_CONNECT_SRC} ${origin}:${port}${defaultTlsOrigin}`;
}
