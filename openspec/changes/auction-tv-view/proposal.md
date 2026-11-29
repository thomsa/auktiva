# Proposal

## Why

Silent auctions run in a hall: a school fair, a church dinner, an office
party. Organizers want a screen on the wall that shows the room what is
happening: which lots are moving, the latest bid, and how long is left. The
approved prototype (`prototypes/bid-sheet/tv.html`) designs that screen. It
shows the lots as paper tickets, most recent bid first, moving to the front
as bids land, with a join ticket telling guests how to bid from their
phones.

This is change 4 of the roadmap in
`openspec/changes/bid-sheet-design-foundation/design.md`. It reuses change
2's tickets, ladder, lot numbers, auction-channel broadcast and client
merge.

## What Changes

- **Route.** A new full-screen route, `/auctions/[id]/tv`, for any member of
  the auction. It has no app chrome: no top bar, tab bar or page canvas.
- **Top line.**
  - The auction name.
  - "Total bids so far": the sum of the current top bids, counting up with
    Framer Motion as bids land. It shows one figure per currency when lots
    use different currencies.
  - The number of bids, and lots with bids "N of M".
  - A countdown to the auction's close.
  - The latest bid ("Latest: Anna R. bid 420 EUR on Lot 07").
- **Grid.** Paper tickets in a 5-wide grid, most recent bid first. Lots
  without bids go last, in lot order. With more than nine lots, the nine
  most recently bid lots are shown.
- **New bids.** A new bid moves its ticket to the front with a Framer Motion
  layout (FLIP) animation. The bid is written onto the ticket's ladder, and
  the ticket gets a static "New bid" stamp (no pulse).
- **Join ticket.** A "Bid from your phone" ticket fills the slot after the
  last lot. It shows the site's address and tells guests to open their
  invite link or ask an organizer.
- **Controls.** A full-screen button, and a link back to the auction. The
  cursor and controls hide after 3.5 s idle and return on any input. The
  screen is kept awake while the view is visible, where the browser allows
  it.
- **Christmas.** The garland hangs under the TV header, the lot numbers are
  kraft tags, and the tickets have ribbon edges.
- **Privacy.** Bidder names always follow the member view. The TV never
  says "You" and never shows standings, whoever is signed in on the screen.
- **Live data.** It uses the same auction channel and `bid:new` as the
  auction page. It falls back to polling when realtime is off.
- **Entry point.** "Open TV view" on the auction page, for owners and admins,
  opens the route in a new tab.
- **Locales.** All strings in en, de, es, hu and pl.

## Dependencies

- **Change 2 (`auction-lot-tickets-live-bids`) must be published first.**
  This change uses its:
  - details fields (`lotNumber`, `lastBids`, `lastBidAt`);
  - auction-channel `bid:new`;
  - `applyBidNewEventToAuctionItems`;
  - `Ticket`, `LotMarker`, `BidLadder` and `LiveBidsIndicator`.
- **Parallel work.** Runs in parallel with changes 3 and 5 in its own
  worktree. It owns `src/pages/auctions/[id]/tv.tsx`,
  `src/components/tv/*`, `src/styles/tv.css` and the `auction.tv.*`
  message keys.
  - The only shared page is `src/pages/auctions/[id]/index.tsx`, for the
    "Open TV view" button. Neither change 3 nor change 5 touches it.

## Capabilities

### New Capabilities

- `auction-tv-view`: the presentation screen, covering its access, content,
  ordering, live behaviour, controls and privacy.

### Modified Capabilities

None.

## Impact

- **Pages:**
  - `src/pages/auctions/[id]/tv.tsx` (new).
  - `src/pages/auctions/[id]/index.tsx`: the "Open TV view" action.
- **Components:** new `src/components/tv/`:
  - `TvHeader.tsx`, `TvGrid.tsx`, `TvTicket.tsx`, `JoinTicket.tsx`;
  - `TotalBidsSoFar.tsx`, `TvControls.tsx`;
  - `useIdle.ts`, `useWakeLock.ts`;
  - `tv-order.ts` and `tv-totals.ts`, with tests.
- **Styles:** new `src/styles/tv.css`, imported from `globals.css`.
- **Messages:** `messages/{en,de,es,hu,pl}/auction.json` (`auction.tv.*`).
- **Docs:** root `DESIGN.md` (TV view section), and a short user docs note
  in `docs/content`.
- **No** API, realtime, schema or dependency change. The route reuses
  `GET /api/auctions/[id]/details`.
