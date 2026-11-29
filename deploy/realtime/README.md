# Auktiva realtime server

Use the [realtime runbook](../../docs/content/developers/realtime.mdx) to set
up the VM, configure Auktiva, and verify delivery.

Copy `.env.example` to `.env` and set the host, ACME contact, credentials, and
allowed origins before starting Compose. The sample selects the `proxy`
profile for `docker compose up -d`. Caddy handles HTTP redirects and TLS on
ports 80 and 443. Use `docker compose --profile no-proxy up -d` for an existing
proxy on the VM. This selects `realtime-local` with `127.0.0.1:6001` as the
default host listener. Use the same profile for later Compose operations,
or set `COMPOSE_PROFILES=no-proxy` in `.env` to make it the default.

## Security hardening

### Image pin

Both profiles use the same immutable Sockudo image for Linux amd64 and arm64.

```text
ghcr.io/sockudo/sockudo:master@sha256:a78a479bf105a06093982b41f23c86be0803ddc65e414dec4fad2b6a6fe1e9c6
```

This digest pins the official Docker build of `master` at commit
`2e9eae028808172b0870ce07a49c1e975ec2967e` on purpose. Sockudo 5.2.0, the
latest tag, is affected by these
[upstream advisories](https://github.com/sockudo/sockudo/security/advisories):

- `GHSA-gg5j-wcw2-v78r`: wildcard subscriptions receive private-channel
  messages
- `GHSA-r5q6-rw3h-q24r`
- `GHSA-4795-c9wj-3q58`
- `GHSA-xfrj-v26g-242j`

The fixes ship in 5.2.1, which is not tagged yet. When it is released,
resolve its digest with
`docker buildx imagetools inspect ghcr.io/sockudo/sockudo:5.2.1`, switch the
image line to `ghcr.io/sockudo/sockudo:5.2.1@sha256:<digest>`, and run the
smoke check. Never use `latest` or another tag without a digest.
[Docker workflow](https://github.com/sockudo/sockudo/actions/runs/45516957878)
[Source commit](https://github.com/sockudo/sockudo/commit/2e9eae028808172b0870ce07a49c1e975ec2967e)

The proxied profile uses `caddy:2.11.9-alpine` with
[automatic HTTPS](https://caddyserver.com/docs/automatic-https).

### Connection quota

`SOCKUDO_DEFAULT_APP_MAX_CONNECTIONS` caps concurrent WebSocket connections
for the app. Sockudo defaults to 100, which a single busy auction can exceed.
The bundle sets `REALTIME_MAX_CONNECTIONS=1000` by default. Auktiva opens one
connection per browser tab, so size it as:

```text
peak concurrent viewers x tabs per viewer (about 2) x 1.25 headroom
```

1000 covers about 400 viewers at once, for example a room of bidders on one
venue network plus remote viewers. Each idle connection costs little memory,
so raise it rather than cut it close. The quota is a backstop against
connection floods, not a capacity plan.

### Rate limits

The rate limiter (`RATE_LIMITER_ENABLED=true`) counts per client IP:

| Limit              | Default          | Variable                           |
| ------------------ | ---------------- | ---------------------------------- |
| WebSocket connects | 300 per minute   | `REALTIME_WS_CONNECTS_PER_MINUTE`  |
| HTTP API requests  | 60000 per minute | `REALTIME_API_REQUESTS_PER_MINUTE` |

Many bidders at one venue share a NAT address, and every client reconnects at
once after a network drop, so the WebSocket limit allows bursts of a few
hundred.

The API limit counts Auktiva's own traffic. Every publish,
`terminate_connections` call and batch of `channels:rotated` is one signed
request, and on Vercel they all come from the few addresses its functions
use. A request over the limit gets `429`, and its event is lost: Auktiva logs
the failure and does not retry. Count the requests in the busiest minute:

```text
bid                          about 4 (bid:new to the item and auction
                             channels in one request, bid:outbid,
                             notification x 2)
item published, N members    2 x (N - 1) + 1
member removed or leaving    1 terminate + 1 per 100 remaining members
                             + 1 per active item they bid on
                             + 2 per item whose lead changes
account deleted              1 terminate + 1 per 100 remaining members
                             in every auction the user belonged to
```

Set `REALTIME_API_REQUESTS_PER_MINUTE` to at least twice that. Bulk-publishing
50 items to an auction with 20 members is 50 x 39 = 1,950 requests, more than
the 1,200 earlier versions of this bundle allowed. 60,000 covers 100 items
published at once to an auction with 150 members (29,900 requests) twice over.

A bid's `bid:new` goes to the item channel and the auction channel in one
trigger request, so the request count per bid is unchanged. Delivered
messages are not limited here, but they scale with open auction pages: every
open page of the item and every open auction page or TV view receives one
message per bid.

The API limit is a backstop, not an access control. Sockudo rejects every API
request without a valid signature made with the app secret, so the limit is
not what keeps others out, and a tight limit only drops Auktiva's own events. It stays on because `RATE_LIMITER_ENABLED` switches
both limits together, and the WebSocket limit is worth keeping. At 60,000 per
minute it still caps a flood of unsigned requests from a single address.

Sockudo reads the client address from `X-Forwarded-For`, counting
`RATE_LIMITER_*_TRUST_HOPS` entries from the right. Both profiles have exactly
one proxy in front, so the bundle sets `REALTIME_TRUST_HOPS=1`:

- `proxy`: Caddy replaces any client-supplied `X-Forwarded-For` with the peer
  address, and Sockudo is reachable only through Caddy.
- `no-proxy`: the listener is on `127.0.0.1`, so only a proxy on the VM can
  reach it. That proxy must set `X-Forwarded-For`, for example nginx with
  `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`. Without the
  header, every client shares the proxy's address and one limit.

With zero hops Sockudo would count the proxy's address for every client, so
the whole site would share one connect limit. Add one hop for each further
proxy that appends to `X-Forwarded-For`, such as a CDN in front of Caddy. Set
`REALTIME_TRUST_HOPS=0` only when clients connect to Sockudo directly.

### HTTP API

Caddy proxies only `/app/*` (WebSocket), `/apps/*` (signed HTTP API) and
`/up`. Request bodies on `/apps/*` are limited to 1 MB. Auktiva signs browser
connections in with Pusher user authentication (`pusher:signin`), so the
bundle sets `SOCKUDO_DEFAULT_APP_ENABLE_USER_AUTHENTICATION=true`.
Sockudo rejects `pusher:signin` without it, and with it closes connections
that have not signed in within `USER_AUTHENTICATION_TIMEOUT` (3600 seconds
by default). When a
member is removed or leaves an auction, the server calls
`POST /apps/{appId}/users/{userId}/terminate_connections`. Keep `/apps/*`
proxied to Sockudo in any custom proxy configuration.

`CONNECTION_RECOVERY_ENABLED` and `HTTP_API_USAGE_ENABLED` are set to `false`
explicitly. Auktiva does not use connection recovery, and the usage endpoint
reports server memory.

### Production VM

The production VM's Caddy and Sockudo configuration currently differ from
this bundle: the Sockudo dashboard is served on the push host. The owner has
accepted this for now and plans to move it behind Tailscale. Apply the
settings above on the VM, either by deploying this bundle or by copying the
Sockudo environment and the Caddy `request_body` limit, then redeploy with
`docker compose pull` and `docker compose up -d`. Repeat the health and smoke
checks afterwards.

## Settings reference

| Setting                                                                                                                                                      | Pinned upstream reference                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HOST`, `PORT`, `SOCKUDO_DEFAULT_APP_ENABLED`, `SOCKUDO_DEFAULT_APP_ID`, `SOCKUDO_DEFAULT_APP_KEY`, `SOCKUDO_DEFAULT_APP_SECRET`                             | [Sockudo environment variables](https://github.com/sockudo/sockudo/blob/2e9eae028808172b0870ce07a49c1e975ec2967e/docs/content/docs/reference/environment-variables.mdx)                       |
| Pusher clients use Protocol V1 by default, retaining Pusher HTTP signing and WebSocket frames                                                                | [Sockudo HTTP and WebSocket endpoints](https://github.com/sockudo/sockudo/blob/2e9eae028808172b0870ce07a49c1e975ec2967e/docs/content/docs/reference/http-endpoints.mdx)                       |
| `/up` reports dependency health                                                                                                                              | [Sockudo operational endpoints](https://github.com/sockudo/sockudo/blob/2e9eae028808172b0870ce07a49c1e975ec2967e/docs/content/docs/reference/http-endpoints.mdx#operational-endpoints)        |
| `METRICS_ENABLED`, `METRICS_HOST`, `METRICS_PORT` enable the internal `9601` metrics listener                                                                | [Sockudo metrics variables](https://github.com/sockudo/sockudo/blob/2e9eae028808172b0870ce07a49c1e975ec2967e/docs/content/docs/reference/environment-variables.mdx#metrics-and-rate-limiting) |
| `SOCKUDO_DEFAULT_APP_ALLOWED_ORIGINS` takes a comma-separated browser origin list. `SOCKUDO_DEFAULT_APP_ENABLE_CLIENT_MESSAGES=false` disables client events | [Sockudo default app variables](https://github.com/sockudo/sockudo/blob/2e9eae028808172b0870ce07a49c1e975ec2967e/docs/content/docs/reference/environment-variables.mdx#default-app-bootstrap) |
| `SOCKUDO_DEFAULT_APP_ENABLE_USER_AUTHENTICATION`, `SOCKUDO_DEFAULT_APP_MAX_CONNECTIONS`                                                                      | [Sockudo default app parsing](https://github.com/sockudo/sockudo/blob/2e9eae028808172b0870ce07a49c1e975ec2967e/crates/sockudo-core/src/options/env/apps.rs)                                   |
| `RATE_LIMITER_*`, `HTTP_API_USAGE_ENABLED`                                                                                                                   | [Sockudo runtime parsing](https://github.com/sockudo/sockudo/blob/2e9eae028808172b0870ce07a49c1e975ec2967e/crates/sockudo-core/src/options/env/runtime.rs)                                    |
| `CONNECTION_RECOVERY_ENABLED`                                                                                                                                | [Sockudo maintenance parsing](https://github.com/sockudo/sockudo/blob/2e9eae028808172b0870ce07a49c1e975ec2967e/crates/sockudo-core/src/options/env/maintenance.rs)                            |
