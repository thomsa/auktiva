# Design

## Context

- **Reference.** `prototypes/bid-sheet/tv.html` and
  `assets/js/tv.js` are read-only.
  - **Layout.** A header with the name, total and bar. `.tv-grid` is 5×2,
    with `vh` and `vw` sizing and a two-column fallback below 900px.
  - **Behaviour.** FLIP through `animate()` springs: stiffness 170 and
    damping 22 for the lifted card, 230 and 28 for the others, and scale 1.04
    to 1. The count-up runs 1.1 s with ease `[0.16, 1, 0.3, 1]`.
  - **Join ticket.** It is the tenth slot when there are fewer than ten
    lots.
  - **Idle.** After 3.5 s the cursor hides and the controls fade.
  - **Wording.** "Raised so far" is the prototype's wording. The owner
    replaced it with "Total bids so far" (D5).
- **Base.** Change 2 provides:
  - **Details fields.** `GET /api/auctions/[id]/details` returns every
    visible item with `lotNumber`, `lastBidAt` and member-view `lastBids`
    (no owner privilege). It also returns `currentBid`, `currencyCode`,
    `_count.bids`, `endDate` and the viewer-specific `userHasBid` and
    `highestBidderId`.
  - **Live events.** `bid:new` arrives on
    `private-auction-{id}-{key}`, built by `buildBidNewEvent`, so hidden
    bidders come without name or id.
  - **Client pieces.**
    - `applyBidNewEventToAuctionItems` and `resolveAuctionPageRefresh`.
    - `Ticket`, `TicketShadow`, `LotMarker`, `BidLadder` and
      `LiveBidsIndicator`.
    - `useAuctionChannelKey` and `usePrivateAuctionChannel` (on `main`).
- **Chrome.** The auction page's `getServerSideProps` (`withAuth`, then
  `getUserMembership`, `hasUserLeftAuction` and the redirects) is the access
  pattern to copy. `PageLayout` and `Navbar` are rendered by pages, not by
  `_app`, so a page that omits them has no app chrome. `SeasonGarland` and
  `useSeason` come from change 1.
- **Formatting.** `formatAuctionAmount(amount, profile)` in
  `src/lib/currency-display.ts`. `useFormatters()` in
  `src/i18n/formatting.ts`.

## Goals / Non-Goals

**Goals:**

- A screen an organizer can open on a hall TV in one click, legible from
  across a room, that stays correct for hours.
- The same privacy as any member's view, whoever is signed in.

**Non-Goals:**

- A signed-out or tokenised display link (D1).
- Showing an invite link or QR code (D7).
- Remote control of the screen, sound, or per-lot pinning.

## Decisions

### D1. Access: a members-only route

- **Route.** `src/pages/auctions/[id]/tv.tsx`, guarded by `withAuth` and the
  auction page's membership check.
  - A member gets the page.
  - A signed-in non-member gets the same not-found or left response as the
    auction page.
  - A signed-out visitor goes to login with a return URL.
- **Who may open it.** Any member, because the TV shows nothing a member
  cannot already see on the auction page.
- **The button.** "Open TV view" appears only for OWNER and ADMIN (D10).
- **SSR props.** `auctionId`, `auctionName`, `endDate`, `channelKey` and
  `role`.

_Alternative:_ a tokenised display link that works without signing in.

- It would let a screen run with no member account, and survive session
  expiry.
- It needs a new secret column and migration, a rotation story alongside
  #75's channel-key rotation, an unauthenticated read path, and an
  unauthenticated channel auth path. Each of these weakens the privacy model
  #75 and #76 just hardened.
- Rejected for now. It can follow if organizers ask for it.

### D2. Data and live updates

- **Data.** The page reuses `auctionDetailsKey(auctionId)` with SWR, so no
  new endpoint is needed.
- **Live wiring.** As on the auction page (change 2 D3):
  - `useAuctionChannelKey`, then `usePrivateAuctionChannel`, then
    `useEvent(BID_NEW)` through `applyBidNewEventToAuctionItems`;
  - `useEvent(ITEM_CREATED, mutate)`, plus the reconnect and channel-change
    refreshes;
  - `resolveAuctionPageRefresh` (5 s when not live, 30 s safety net when
    live).
- **Ignored fields.** The TV ignores the merge's `needsRevalidate`, and the
  details' `userHasBid`, `highestBidderId` and `isMine`, because it shows no
  standings.
- **Errors.**
  - A 403 renders `AuctionAccessLost`.
  - A 401 (the session expired) renders a full-screen sheet, "Signed out.
    Sign in again to keep this screen live" (`auction.tv.signedOut`), with a
    sign-in link that returns here.
  - A network error keeps the last data and shows the indicator as paused.

### D3. Ordering and capacity

A pure `orderTvLots(items, max = 9)` in `src/components/tv/tv-order.ts`:

- **Included:** published items only. Drafts are excluded even when the
  viewer created them.
- **Order:** lots with a bid by `lastBidAt` desc, then lots without bids by
  `lotNumber` asc.
- **Cap:** the first `max`.
- **Join ticket:** always rendered after the returned lots, so the grid shows
  at most ten slots in a 5×2 grid.
- **Gaps:** with fewer than nine lots the remaining slots stay empty and the
  join ticket sits right after the last lot, as in the prototype.

It is unit-tested for ordering, ties, no-bid placement, the cap, drafts, and
a bid on a lot outside the top nine bringing it into view.

### D4. FLIP move and the New bid stamp

- **Layout animation.** `TvGrid` renders each `TvTicket` as a
  `motion.article` with `layout` and `key={item.id}`, inside `LayoutGroup`
  and `MotionConfig reducedMotion="user"`. When the order changes, Framer
  Motion animates each ticket from its old place.
  - The ticket that moved to the front is lifted: z-index 5, scale 1.04 to
    1, spring stiffness 170, damping 22.
  - The others use stiffness 230, damping 28.
- **The ticket itself.** It reuses `Ticket` and `TicketShadow`, so the mask
  and shadow move with it. The paper is never re-coloured; the glow follows
  change 2 D7.
- **New bid stamp.** A static pen-on-pen-wash "New bid" stamp
  (`auction.tv.newBid`) sits top-right, rotated 4deg. It shows on the one
  ticket that took the latest bid. There is no entrance animation, pulse or
  loop.
- **Ladder.** The ticket's ladder writes the new line with `useLadderWrite`.
- **Under reduced motion,** tickets reorder instantly and the ladder shows
  the result.
- **Burst handling.** Several bids within the spring time simply retarget
  the animation, and the latest bid wins the front.

### D5. Top line and the total's wording

`TvHeader` shows:

- **The auction name**, at 900 weight, clamped to one line.
- **The total bids so far** (`TotalBidsSoFar`).
  - **Value.** A pure `topBidTotals(items)` in `tv-totals.ts` sums
    `currentBid` over published items that have at least one bid, grouped by
    currency.
  - **One currency:** one large figure.
  - **Several currencies:** one figure per currency on one line, largest
    first, each with its unit, and no converted grand total.
  - **Count-up.** `animate(from, to, { duration: 1.1, ease: [0.16, 1, 0.3, 1], onUpdate })`
    formats each frame with `formatAuctionAmount` for that currency. Under
    reduced motion it shows the value at once.
  - **Label.** "Total bids so far" (`auction.tv.totalBidsSoFar`), the
    owner's wording. Planned translations: de "Gebote bisher insgesamt", es
    "Total de pujas hasta ahora", hu "Eddigi licitek összesen", pl "Suma
    ofert do tej pory".
  - **Note.** A short line under the label: "Sum of the current highest
    bids. Settled offline after the auction." (`auction.tv.totalNote`).
  - **Why not the prototype's "Raised so far":** it implies money has
    already been collected. `PRODUCT.md` forbids implying that Auktiva
    collects or moves money.
- **The bar.**
  - **Bids:** "{count} bids", the sum of `_count.bids`.
  - **Lots:** "{withBids} of {total} lots have bids".
  - **Countdown.** "Bidding closes in {time}" in red marker, to the
    auction's `endDate`.
    - It updates every second in the last hour, otherwise every 15 s.
    - Format: `{d}d {h}h {m}m`, `{h}h {m}m` or `{m}m {ss}s`, through
      `Intl.NumberFormat` and translated unit keys.
    - With no end date it is hidden. After the end it reads "Bidding closed".
  - **Latest bid.** "Latest: {name} bid {amount} on Lot {lot}", with the
    member-view name ("Anonymous" when hidden). It updates on every live bid
    and is `aria-live="polite"`.
- **Connection.** `LiveBidsIndicator`, compact.

### D6. Ticket content on the TV

`TvTicket` shows, from the top:

- `LotMarker` and the title, 2 lines;
- the photo, which fills the free height;
- `Ticket.Tear`;
- `BidLadder` without its header row, sized in `vw`;
- a footer with "{n} bids" and a relative "{x} min ago" through
  `useFormatters().formatRelativeTime`, refreshed every 15 s.

Bidder names come from `lastBids` and the event. Lines marked `isMine` are
rendered with their member-view name, not "You": the TV maps `isMine` to
false. Lots without bids show the starting bid and "Be the first".

Sizing follows the prototype's `vw` and `vh` values, with px minimums, so
it reads at 1280×720 and 3840×2160. Below 900px wide the grid becomes two
scrolling columns.

### D7. Join ticket

`JoinTicket` is a `Ticket` with:

- a phone icon in pen;
- "Bid from your phone" (`auction.tv.joinTitle`);
- the site's host from `window.location.host`, rendered after mount (empty
  during SSR, so no hydration mismatch) and large, in pen;
- "Open your invite link from the organizers, or ask a helper for one."
  (`auction.tv.joinHint`).

It never shows the auction's invite link or a QR code. An invite link on a
wall screen hands membership to anyone who photographs it. A QR invite can
be a later, owner-enabled option.

### D8. Controls, idle and wake lock

`TvControls`, bottom-right:

- **Full screen** and **Exit full screen** (`auction.tv.fullScreen` and
  `exitFullScreen`), through `document.documentElement.requestFullscreen()`.
  The button is hidden when `document.fullscreenEnabled` is false, as on iOS
  Safari.
- **Back to auction** (`auction.tv.back`).

`useIdle(3500)` toggles an `is-idle` class on the page root on
`mousemove`, `keydown` and `pointerdown`.

- **Idle:** the cursor is hidden and the controls go to `opacity: 0` with
  `pointer-events: none`.
- **Keyboard focus wakes the controls**, so they are never focused while
  invisible.

`useWakeLock()` requests `navigator.wakeLock.request("screen")` while the
document is visible, re-acquires it on `visibilitychange`, and fails
silently where unsupported.

### D9. Theme and season

- **Theme.** The page follows the user's theme preference, through the same
  `data-theme` as every page. The desk is the background and the tickets are
  paper in both themes.
- **Season.** `SeasonGarland` is mounted under the header, offset by the
  header's measured height (`--tv-head-h`, set by a `ResizeObserver`). Lot
  numbers are kraft tags and tickets get ribbon edges, both from change 2.
  There is no gift scene and no snow.

### D10. "Open TV view" on the auction page

- **Placement.** A `btn btn-sm` with a desktop icon in the auction page
  header actions, rendered when `isAdmin` (OWNER or ADMIN). It is a plain
  `<a href>` with `target="_blank"` and `rel="noopener"`, labelled "Open TV
  view" (`auction.tv.open`) and announcing that it opens in a new tab.
- **Footprint.** This is the only edit to `src/pages/auctions/[id]/index.tsx`.

## Risks / Trade-offs

- **Session expiry on a long-running screen.** → The D2 signed-out sheet.
  The tokenised link remains a future option.
- **The TV is signed in as an organizer.** → The member view is enforced by
  the data (change 2 D5 has no owner privilege), and the TV ignores
  viewer-specific fields. A test asserts that `TvTicket` never renders
  "You".
- **Mixed currencies with custom profiles.** → No converted total.
  Per-currency figures use each profile's formatting.
- **Large auctions.** → The details payload is the auction page's, and
  rendering is capped at nine tickets.
- **Fullscreen unsupported or denied.** → The button is hidden or fails
  quietly. The page itself has no chrome, so browser full screen (F11) also
  works.
- **Burn-in on static TVs.** → Content moves with bids. The countdown and
  relative times tick.

## Migration Plan

- This is a new route with no data changes.
- Rollback is a revert, which also removes the button.

## Decisions confirmed by the owner (2026-11-29)

- **TV access:** a members-only route; the button for owners and admins
  (D1). There is no tokenised display link.
- **Total wording:** "Total bids so far", the owner's wording, with
  per-currency figures when currencies are mixed and the offline-settlement
  note (D5). Neither "Top bids total" nor "Raised so far" is used.
- **Join ticket:** the site address and instructions, with no invite link or
  QR code (D7).
