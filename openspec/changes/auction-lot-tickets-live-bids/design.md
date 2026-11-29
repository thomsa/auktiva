# Design

## Context

- **Reference.** `prototypes/bid-sheet/` is read-only. Serve it with
  `node prototypes/bid-sheet/serve.mjs` (http://127.0.0.1:4321/).
  - `auction.html` and `assets/css/auktiva.css`: `.paper`, `.ticket`,
    `.tear`, `.lot`, `.ladder`, `.flash`, `.lots.as-list`.
  - `assets/js/app.js`: `placeTears`, `writeBid`, the auction realtime
    wiring.
  - `assets/js/realtime-mock.js`: event shapes.
  - `assets/css/christmas.css` and `assets/js/christmas.js`: `ticketSVG`,
    the three cuts, the ribbon `.perf::before`.
- **Foundation (change 1).** This change uses change 1's work and does not
  redefine it:
  - the token contract D1 to D3 (`text-pen`, `bg-pen-wash`, `border-rule`,
    `text-marker`, `--closed`, ink steps through
    `color-mix(var(--color-base-content))`);
  - the `@theme inline` scope rule (D2): redeclaring `--pen` or
    `--color-base-content` on an element re-themes its subtree;
  - `StatusBadge` stamps (including `variant="mine"` for Your listing),
    `HeaderSheet`, `useSeason` and the `christmas-tokens` allow-list test.
- **Main today** (`origin/main`, da31c51, which includes #75, #76 and #77):
  - **Keyed channels (#75).** `Channels.item(itemId, key)` and
    `Channels.privateAuction(auctionId, key)`.
  - **Publish helpers.** `publishToItem` and `publishToAuction` in
    `realtime-channel.service.ts` read the key at publish time;
    `publishToMany` batches 100 channels per trigger request.
  - **Channel auth.** It requires membership and a matching key. Item
    channels also require a published item or the user's own draft.
  - **Bidder visibility (#76).** `isBidderIdentityHidden({ bidderVisibility,
bidIsAnonymous, itemBidderAnonymous })` in `src/lib/bidder-visibility.ts`
    (Prisma-free). `buildBidNewEvent` omits `bidderId` and nulls
    `bidderName` when hidden. `toBidForDisplay` in `item.service.ts` is
    private and grants the item owner full names.
  - **Bid publish.** `bid.service.ts` publishes `bid:new` only through
    `publishToItem`.
  - **Auction channel.** Only `item:created` is ever published there.
  - **Auction page.** It polls `/api/auctions/[id]/details` every 5 s
    (`usePollingInterval({ priority: "high" })`) and subscribes to nothing.
    `channelKey` is not in its SSR props.
  - **Details payload.** No bids. Items come from
    `getAuctionItemsForListPage`, which returns all visible items with no
    limit, ordered `createdAt desc`.
  - **Reference wiring.** The item page wires realtime in this order:
    `useAuctionChannelKey`, `useItemChannel`, `useRealtimeSWRConfig`,
    `useOnRealtimeReconnect`, `useOnChannelChange`, then `useEvent`.
  - **Connection state.** `useRealtimeStatus(channel)` returns
    `{ isConnected, isEnabled }`.
- **Schema.** `AuctionItem` has no lot number. It has `createdAt`, `id` and
  (since #75) `announcedAt`, which is set on first publication.
- **Rates.** `/api/pusher/auth` allows 240 requests per minute per IP. Each
  private channel costs one request, on every connect and reconnect. The
  Sockudo bundle budgets about 4 API requests per bid.

## Goals / Non-Goals

**Goals:**

- Ship lot cards that look and behave like the prototype, in light, dark and
  Christmas, on phones and desktop.
- Deliver live bids to the auction page through one subscription per page,
  without weakening bidder privacy.
- Give changes 3 to 5 stable primitives (D7 to D9) and a stable client merge
  (D4) that they consume without editing.

**Non-Goals:**

- The item page ticket, the TV route, the landing page and the dashboard.
- Publishing `item:updated` or `item:deleted` to the auction channel (D3
  keeps a safety-net poll instead).
- A stored lot-number column (D6).

## Decisions

### D1. Build on `main` after #76, using its rule as-is

The plan targets `origin/main` at or after da31c51 (#75, #76 and #77 are all
merged), plus change 1. All bidder-name decisions call `isBidderIdentityHidden`. This
change adds no second copy of the rule and no role-based exception to it.
The owner privilege in `toBidForDisplay` stays limited to the item page and
bid list readers it serves today.

### D2. One publish request to both channels

Add `publishBidToItemAndAuction(auctionId, itemId, event, data)` in
`realtime-channel.service.ts`. It does nothing when realtime is off. It reads
the auction key once and calls
`publishToMany([Channels.item(itemId, key), Channels.privateAuction(auctionId, key)], Events.BID_NEW, data)`.
`bid.service.ts` swaps its `publishToItem` call for it, inside the existing
`runInBackground`.

- **Same payload on both channels.** It is the `buildBidNewEvent` result,
  which is safe for every member by construction.
- **One trigger request.** Pusher and Sockudo accept several channels in one
  trigger, so the API request count per bid is unchanged (about 4). Delivered
  messages grow by one per open auction page or TV per bid.
- **Drafts.** A bid can only exist on a published item, so the auction
  channel never carries a draft's bid.

_Alternative:_ two `publish` calls. Rejected, because each costs an extra API
request against `REALTIME_API_REQUESTS_PER_MINUTE`.

### D3. Auction page subscription and fallback

- **SSR.** `getServerSideProps` adds `channelKey` from the membership's
  auction, as the item page does.
- **Hooks.** The page calls:
  - `useAuctionChannelKey(auctionId, channelKey, (k) => Channels.privateAuction(auctionId, k))`;
  - `usePrivateAuctionChannel(auctionId, key)`;
  - `useEvent(channel, Events.BID_NEW, onBid)` and
    `useEvent(channel, Events.ITEM_CREATED, () => mutate())`;
  - `useOnRealtimeReconnect(channel, mutate)` and
    `useOnChannelChange(channel, mutate)`;
  - `useEvent(usePrivateUserChannel(), Events.BID_OUTBID, onOutbid)`.
- **SWR refresh.**
  - Not live (realtime disabled, connecting or failed): today's
    `usePollingInterval({ priority: "high" })` (5 s), with focus
    revalidation.
  - Live: `POLLING_INTERVALS.low` (30 s, paused when hidden) as a safety
    net, because item edits, unpublishing, deletion and admin actions publish
    nothing to the auction channel.
  - A pure `resolveAuctionPageRefresh({ isEnabled, isConnected }, base)` in
    `src/lib/realtime/fallback.ts` decides this and is unit-tested.
- **Lost access.** A 403 keeps `main`'s `accessLost` path
  (`AuctionAccessLost`).

_Alternative:_ zero polling while live, as the item page does. Rejected,
because the auction page would then miss item changes until reload.

### D4. Pure client merge, shared with the TV

New `src/lib/realtime/auction-bid-merge.ts` exports
`applyBidNewEventToAuctionItems(items, event, viewerId)`. It returns the new
items array and a `needsRevalidate` flag. It never mutates.

1. Find the item by `itemId`. If it is unknown, or the bid id is already in
   `lastBids`, leave the array unchanged.
2. Set `currentBid = event.highestBid`, add 1 to `_count.bids`, and set
   `lastBidAt = event.timestamp`. Set `endDate` from `newEndDate` when it is
   present.
3. Prepend a ladder line, keep three lines, and drop the oldest.
   - `bidderName` and `isAnonymous` come from the event.
   - `isMine = event.bidderId === viewerId`.
4. Standing.
   - If `event.bidderId === viewerId`, the viewer leads, so set
     `highestBidderId = viewerId`.
   - If the bidder is identified and is someone else while the viewer had
     bid, the viewer is outbid, so `highestBidderId` becomes null in the
     viewer's view.
   - If the bidder is hidden and the viewer has a stake (`userHasBid`), the
     standing cannot be known (it may be the viewer's own anonymous bid), so
     set `needsRevalidate`.
5. The page coalesces `needsRevalidate` into one `mutate()` after 1 s, with
   at most one fetch in flight.
6. `bid:outbid` on the user channel marks the named item outbid at once.

Tests cover every branch, including a duplicate event, an unknown item, the
viewer's own named bid, a hidden bid with and without a stake, and anti-snipe
`newEndDate`.

### D5. Details API: last three bids in the member view

`getAuctionItemsForListPage(auctionId, userId)` gains, per item:

- `lotNumber: number | null` (D6);
- `lastBidAt: string | null`;
- `lastBids: LadderBid[]`, newest first, at most three.

```ts
interface LadderBid {
  id: string;
  amount: number;
  enteredRepresentation: EnteredRepresentation | null;
  currencyProfileId: string | null;
  createdAt: string;
  bidderName: string | null; // null when hidden
  isAnonymous: boolean; // true when hidden
  isMine: boolean;
}
```

- **Projection.** A new exported, Prisma-free
  `toMemberViewBid(bid, context, viewerId)` in `src/lib/bidder-visibility.ts`
  applies
  `isBidderIdentityHidden({ bidderVisibility, bidIsAnonymous: bid.isAnonymous, itemBidderAnonymous })`.
  It has no owner exception. The ladders, the live event and the TV
  therefore show the same names to everyone. The full item-page history
  keeps its owner view (change 3).
- **`isMine`.** Computed on the server as `bid.userId === viewerId`. It
  reveals nothing about other bidders. The client renders such a line as
  "You", or "You (anonymous)" when hidden.
- **Query.** It stays one `findMany`, with a nested
  `bids: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 3, select }`.
  The select covers `id`, `amount`, `enteredRepresentation`,
  `currencyProfileId`, `createdAt`, `isAnonymous`, `userId` and
  `user { name }`. The raw `userId` never leaves the service. Ordering by
  time is equivalent to ordering by amount, because every accepted bid
  exceeds the current one.
- **Performance check.** QA times the details call on a seeded auction with
  60 items and 40 bids each (task 6.3). If Prisma loads every bid per item
  and the call exceeds 300 ms locally, the fallback is one
  `ROW_NUMBER() OVER (PARTITION BY auctionItemId ...)` raw query, which
  SQLite and libSQL both support. That fallback changes only the service.
- **Existing fields.** `highestBidderId` and `userHasBid` keep their current
  redaction. `details.ts` changes only its types.

### D6. Lot numbers are derived, not stored

`src/lib/lot-number.ts` holds a pure `assignLotNumbers(items)`:

- Published items are numbered from 1 in order of
  `(announcedAt ?? createdAt) asc, id asc`.
- Drafts get `null` and show their Draft stamp in place of a marker.
- The number is the same for every viewer, because drafts never take a
  number.
- It is displayed zero-padded to two digits ("07"), and plainly from 100.

`getAuctionItemsForListPage` applies it over the published rows it already
loads. A sibling `getItemLotNumber(itemId)` (one `count` query on the same
ordering) lets change 3 show "Lot 07" on the item page.

- _Trade-off:_ deleting a published item renumbers the lots after it.
  Deletions during a running auction are rare, and the derived number needs
  no migration.
- _Alternative:_ a stored `AuctionItem.lotNumber` with
  `@@unique([auctionId, lotNumber])`, assigned in
  `announceItemIfFirstPublished` and backfilled by migration. It is
  stable, but it needs a migration, assignment on every publish path
  (create, edit, bulk edit, CSV import), and care under concurrent
  publishes. The helper's signature lets a stored column replace it later
  without touching the UI. The owner chose the derived number with no
  migration (see "Decisions confirmed by the owner").

### D7. Paper ticket primitive

**`src/styles/paper.css`** (new, imported from `globals.css` after
`theme.css`).

- **`.paper` sets a dark-ink token scope**, using the light-theme values from
  the prototype's `.paper, .ticket` block:
  - inks and lines: `--color-base-content: #14213d`, `--color-base-100:
#f9f6ef`, `--pen: #1d3bb5`, `--pen-hover`, `--pen-wash: #e9eefc`,
    `--marker: #c41f36`, `--rule: #c9dcf0`, `--hair`;
  - stamps and status: `--color-success: #0a6b3b`, `--win-wash`,
    `--color-warning: #a14d06`, `--outbid-wash`, `--closed: #14213d`;
  - actions: `--color-primary: #1f3fbf` and `--color-primary-content: #fff`.
- **Effect of the scope.** Through D2 of change 1, every utility inside a
  ticket (`text-pen`, `text-ink-3`, stamps, buttons) reads dark ink in both
  themes.
- **Background.** The prototype's `--paper-texture` data-URI SVG (four
  `feTurbulence` layers at 320px) is layered over a radial edge tint and the
  `#f9f6ef` paper fill. It is declared only on `.paper`. It is
  server-rendered CSS, so there is no SSR or hydration difference.
- **`.ticket` adds the cut mask.** This is the prototype's three radial
  gradients composited with `intersect` (and the `-webkit-` form):
  - **Side notches** (`circle 9px`) at `--tear-y`.
  - **Notch position.** On lot cards, `--tear-y` is
    `calc(100% - var(--tear-from-bottom))`, in rem, because the ladder always
    renders exactly three ruled rows and a single-line footer (D9). The
    notches therefore line up at first paint with no measurement, and scale
    with the user's text size.
  - **Bottom perforation.** A row of `circle 3.4px` holes every 11px along
    the bottom edge.
- **`.tear`.** The dotted perforation line, 4px high, dots in 28% ink.
- **Shadow.** A per-card wrapper, `.ticket-shadow`, applies the prototype's
  two `drop-shadow`s (a dark-theme variant too), so the shadow follows the
  cuts.
  - It sits on each card, not the grid as in the prototype, so a bid writing
    onto one card repaints only that card's filter.
  - Hover lifts the wrapper by `translateY(-3px) rotate(-0.25deg)`, with no
    lift under reduced motion.
- **New-bid highlight.** `.ticket-glow::after` is an absolutely placed,
  `pointer-events: none` overlay. It animates only `opacity` (1.4 s, from an
  inset `box-shadow` of 10% pen to 0). It never sets `background` on the
  ticket, so the paper stays visible.
  - `src/styles/paper.test.ts` parses `paper.css` and fails if any rule for
    `.ticket-glow`, `.flash` or a `@keyframes` used by them declares
    `background`, `background-color` or `background-image`. This guards the
    bug the owner hit in the prototype.

**`src/components/paper/Ticket.tsx`.**

```ts
<Ticket as="article" cut="card" | "flat" tearFromBottom="7.25rem" | "measure" glowKey={bidId?}>
```

- **`cut="card"`** gives the mask and perforations.
- **`cut="flat"`** keeps the paper and drops the mask, perforations and
  shadow (list rows, D10).
- **`"measure"`** places the notches by measuring the child `.tear` with a
  `ResizeObserver`. Change 3 uses it for the item-page ticket, whose stub
  height varies. Until the first measurement, the notches are omitted
  rather than misplaced.
- **`glowKey`** restarts the glow when it changes, and does nothing under
  reduced motion.

The component exposes `Ticket.Tear` and composes with `TicketShadow`.

**Changes 3 to 5 extend, not edit.** They add their own classes in their own
files (for example `item-ticket.css`, `tv.css`). Every component in
`src/components/paper/` belongs to this change; later changes raise a gap
rather than fork it.

### D8. Lot marker and its Christmas tag

`src/components/paper/LotMarker.tsx`: `{ number: number | null, size: "md" | "lg", label?: string, index: number }`.

- **Year-round marker.** The prototype's hand-drawn ring SVG in
  `text-marker`, stroke 2.6. The number is 900 weight, rotated -6deg.
  - Sizes: md 48×44 with a 17px number; lg 64×58 with a 22px number.
- **Accessible name.** A visually hidden "Lot 7" (`common.lot.label`) is the
  marker's text for assistive technology; the SVG is `aria-hidden`.
- **Christmas tag.** In season the ring is replaced by the kraft gift tag
  ported from `christmas.js` `ticketSVG`:
  - a card with fibres, a printed double frame, the label (default "LOT"
    from `common.lot.tagLabel`, translated), a punch hole with a reinforcing
    ring, and twine;
  - the cut alternates by `index % 3`: pinked, torn (deckled) or perforated
    stub;
  - size 84×54 (md) and 108×70 (lg), the larger size the owner chose;
  - change 5 passes `label` for "STEP".
- **No hydration mismatch.** `useSeason()` is `null` on the server.
  - CSS under `html[data-season="christmas"]` reserves the tag size and
    hides the ring at first paint, so the number shows alone in the
    reserved box.
  - The tag SVG mounts after hydration, without moving layout.
  - Outside the season no tag markup exists (seasonal-theming, "Outside the
    season nothing remains").
- **Shared filters.** The `xk-fibre` and `xk-deckle` filters live once per
  document, in `src/components/paper/PaperDefs.tsx`. It is mounted in
  `_app.tsx` and renders `null` outside the season, so many tags share one
  set of filters instead of N copies.

### D9. Bid ladder

`src/components/paper/BidLadder.tsx`, the card variant.

- **Header row.** "Bidder" and "Bid ({currency})", 11px 800 uppercase, with
  a 2px ink rule beneath.
- **Exactly three ruled rows**, oldest at the top and current at the bottom,
  as in the prototype's auction cards.
  - **Older rows** are struck: a 1.5px pen line at 60%, rotated -0.9deg, in
    78% pen.
  - **The current row** is 22px 900 pen with the currency unit.
  - **Viewer standing.** If the viewer has a stake, the current row is green
    when they lead and amber when they are outbid. The stamps on the photo
    still carry the label, so colour is never the only signal.
  - **Fewer than three bids.** Pad with a "Starting bid {amount}" row, a
    blank ruled row, and an italic "Be the first" row (no bids), so every
    ticket keeps its height.
- **Names.** `bidderName`, or "Anonymous" when hidden, or "You" / "You
  (anonymous)" for `isMine`.
- **Amounts.** Formatted with `formatAuctionBidDisplay` from
  `src/lib/currency-display.ts`, so denominations and profile precision show
  as they do elsewhere.
- **Motion.** `useLadderWrite(lines)` is exported for change 3. It detects a
  new current line by bid id:
  - strike the previous current line (scaleX 0→1, 0.42 s);
  - then write the new line (`clip-path: inset(0 100% 0 0)` → `inset(0)`,
    0.5 s, change 1's `--ease`);
  - under reduced motion, render the result directly.
- **Live region.** The ladder is not one; announcements come from the
  toolbar (D11).

Line primitives (`LadderRow`, `LadderHeader`) are exported so change 3 can
compose the full bid history without editing this file.

### D10. Lot cards: grid tickets, list rows

**`ItemCard`** becomes, inside `TicketShadow`, a
`Ticket cut="card" tearFromBottom` with these parts:

- **Top.** `LotMarker` (or the Draft stamp for drafts) and the 2-line 16px
  800 title. The title link's `::after` covers the card for one click
  target, with a pen focus ring.
- **Photo.** 16:10 with `object-fit: cover`, greyscale when ended. The status
  stamp sits on the photo 12px from the corner: Draft, Won, Ended, Winning,
  Outbid, then Your listing in red marker.
- **The rest.** A 2-line description, `Ticket.Tear`, `BidLadder`, and a
  footer with the bid count and the closing time in red marker.
- **Hidden controls.** The edit button appears on hover and on focus within
  (change 1 D10).

It keeps its props, plus `lotNumber`, `lastBids`, `lastBidAt` and `index`.

**`ItemListItem`** is a `Ticket cut="flat"` row.

- **Paper.** It keeps the paper, texture and dark ink.
- **Dropped.** The notches, perforations, ribbon and shadow, because rows sit
  flush in a list. The list stays one ruled column with hairline separators.
- **Order.** A 72px square photo, marker and title, footer facts, the
  current bid row only, then the edit control.
- **Phones.** Below 640px, the facts wrap under the title.

This follows the prototype's `.lots.as-list`, and the owner confirmed it
(see "Decisions confirmed by the owner").

The grid stays `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` with 20px gaps.

### D11. Auction header and toolbar

**`AuctionOverviewHeader`** adds a tally strip for OWNER and ADMIN, as in the
prototype's `.tally.org-only`.

- **Layout.** Four cells on a 2px ink top rule, 11px uppercase labels, 26px
  900 tabular values, and 2×2 below 640px.
- **Cells.**
  - **Status:** the existing phase label, in pen.
  - **Time left:** in red marker, from the existing timing.
  - **Bids:** the sum of `_count.bids`.
  - **Items with bids:** "N of M".
- **Source.** All values come from the details data on the client, so live
  merges update them.

**Items toolbar** (on the auction page), for every member:

- **`LiveBidsIndicator`** (new, `src/components/auction/LiveBidsIndicator.tsx`,
  reused by change 3).
  - It is a `role="status"` line built on `useRealtimeStatus(channel)`.
  - Connected: green dot, "Live bids".
  - Connecting: grey dot, "Connecting…".
  - Enabled but failed or disconnected: "Live bids paused · updating every
    few seconds".
  - Realtime not configured: no indicator. The page polls silently, which
    `realtime-degradation` on `main` allows.
- **`YourBidsTally`.**
  - **Text:** "Your bids: {winning} winning · {outbid} outbid". "winning" is
    in success green and "outbid" in warning amber, each with its word.
  - **Counts:** only over items that are still running and where
    `userHasBid` is set. Winning means `highestBidderId === userId`.
  - **Empty:** hidden when the viewer has no bid on a running item.
  - **Updates:** its count changes are announced politely, at most once per
    2 s.

### D12. Christmas pieces

These live in `christmas.css` under `html[data-season="christmas"]`. They
use only decoration-local variables, so the `christmas-tokens` allow-list
test keeps passing.

- **Ribbon edge.** The ticket's top edge, `.ticket::before`, 4px, becomes the
  candy-stripe ribbon from the prototype: a repeating -45deg gradient of
  cranberry, paper, fir, paper.
- **Kraft tags.** D8.
- **Paper action colour.** In season, the paper scope's
  `--color-primary` and `--color-primary-content` take the light season
  values (`#a51d36` / `#fff`) in both themes, so a button on paper is
  cranberry in season. These two tokens are on the allow-list.

Bid ink, the marker, stamps and the paper colour never change in season.

### D13. Strings and parity

New keys, in all five locales:

- `common.lot.label`: "Lot {number}".
- `common.lot.tagLabel`: "LOT". Translations: de "LOS", es "LOTE",
  hu "TÉTEL", pl "LOS".
- `common.ladder.bidder`, `bidIn`, `startingBid`, `beFirst`, `anonymous`,
  `you`, `youAnonymous`.
- `auction.tally.status`, `timeLeft`, `bids`, `itemsWithBids` ("{count} of
  {total}").
- `auction.live.connected`, `connecting`, `paused`.
- `auction.yourBids`: an ICU plural for the winning and outbid counts.

New `src/i18n/messages-parity.test.ts`:

- It loads every `messages/{locale}/*.json` and fails when a key exists in
  `en` but not in another locale, or the reverse.
- It also fails if any message value contains "bid sheet" in any case,
  because that is the design's internal name only.
- Changes 3 to 5 rely on this test.

### D14. Performance and limits

- **Subscriptions.** One per auction page (plus the existing user channel),
  so channel auth stays at about two requests per page load.
- **Publish requests.** The count per bid is unchanged (D2).
- **Delivered messages.** They grow by one per open auction page or TV per
  bid. On the hosted Pusher driver, message quotas scale with that. The
  realtime docs say so.
- **Client merge.** In place and O(items), with no refetch except D4's
  coalesced case.
- **Paint.** Masks and filters are per card. `content-visibility: auto` on
  cards below the fold limits paint cost on large auctions. It is applied to
  the shadow wrapper, and checked not to break the drop-shadow.
- **Texture.** One data URI, decoded once and shared by every ticket.

## Risks / Trade-offs

- **Rebase onto keyed channels.** Change 1 predates #75. The auction page,
  `ItemCard` and `ItemListItem` diverged. → Merge `main` into change 1 before
  publishing it. The prediction is one conflict file
  (`src/pages/auctions/[id]/index.tsx`). This change then starts clean.
- **Stale standings for hidden bids.** → D4 revalidation, plus the
  authoritative `bid:outbid`.
- **Missed item changes while live.** → The 30 s safety-net poll (D3).
- **Lot renumbering after deletion** (D6). → It is documented, and an open
  decision for the owner.
- **Mask support.** `mask-composite: intersect` needs Safari 15.4 or later;
  the `-webkit-mask-composite` form covers older WebKit. Where masks are
  unsupported, the ticket shows uncut paper.
- **Contrast on paper in dark mode.** All ink is the light set on a light
  paper. QA measures stamps and the current-bid colours on `#f9f6ef`.
- **Overlap with `auction-custom-currencies-and-rules`** (open tasks 4.4 and
  5.1). This change formats ladder amounts with the existing
  `formatAuctionBidDisplay`; whichever lands second rebases.

## Migration Plan

- There is no data migration.
- `bid:new` gains a second channel. Older clients ignore it, because nothing
  bound it on the auction channel before.
- Rollback is a revert. The details API additions are additive.
- The realtime docs and `deploy/realtime/README.md` sizing note record the
  second channel.

## Decisions confirmed by the owner (2026-11-29)

- **Lot numbers:** derived (D6), with no migration and no stored column.
- **List view:** the paper is kept and the cuts are dropped (D10).
- **Polling:** a 30 s safety net while live, and 5 s when not (D3).
- **Tally visibility:** owners and admins only, as the prototype has it
  (D11).
