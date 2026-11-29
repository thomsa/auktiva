# Proposal

## Why

The approved redesign (prototype in `prototypes/bid-sheet/`) turns every lot
on the auction page into a paper ticket with a ruled list of its last bids.
New bids are written onto the ticket as they land. Today the auction page
polls every 5 seconds and shows only a price and a count. `bid:new` reaches
only `private-item-{itemId}-{key}`, so a lot card cannot update live, and the
details API returns no bids at all.

This is change 2 of the five-change roadmap in
`openspec/changes/bid-sheet-design-foundation/design.md` ("Delivery
roadmap"). It ships the paper ticket, lot marker and bid ladder primitives
that changes 3, 4 and 5 reuse, plus the live wiring that the TV view
(change 4) reuses.

## What Changes

- **Paper ticket primitive.** Plain off-white paper (`#f9f6ef`), one colour
  in every theme, with a quiet SVG-noise texture and dark ink whatever the
  theme. A tear-off perforation runs above the bid lines, with a notch cut
  into each side, and the bottom edge is stamp-perforated. The cuts are a CSS
  mask; the shadow comes from a `drop-shadow` on the parent. The new-bid
  highlight is an inset glow over the paper and never replaces its
  background.
- **Lot marker.** The lot number in red marker inside a hand-drawn ring.
  Lots are numbered in publication order per auction; drafts have no number.
- **Bid ladder.** The last three bids on ruled lines. Older bids are struck
  through with a pen stroke, a new bid is written in, and the current bid is
  in bold pen. Under reduced motion only the result shows.
- **Lot cards.** `ItemCard` (grid) becomes a paper ticket with the marker,
  photo, ladder and footer. `ItemListItem` (list) keeps the paper but drops
  the cut shape, and shows only the current bid.
- **Auction header.** A tally strip (Status, Time left, Bids, Items with
  bids) for owners and admins. For everyone: "Your bids: N winning · M
  outbid" and a "Live bids" connection indicator.
- **Server.** `bid:new` goes to the item channel and the auction channel in
  one publish request, with the same payload. That payload is built by the
  shared `buildBidNewEvent`, so hidden bidders are sent without id or name.
- **Details API.** `GET /api/auctions/[id]/details` adds, per item, the lot
  number, the time of the last bid, and the last three bids in the member
  view. The view comes from the shared `isBidderIdentityHidden` rule; no
  reader gets owner privilege, and each line carries an `isMine` flag.
- **Client.** The auction page subscribes to its keyed auction channel. It
  applies `bid:new` in place, revalidates on `item:created`, and keeps a slow
  poll as a safety net while live. It falls back to today's 5-second polling
  when realtime is disabled or disconnected.
- **Christmas.** Kraft gift-tag lot numbers, in the larger size the owner
  chose: a printed frame, a "LOT" label, three cuts (pinked, torn,
  perforated stub), a punch hole and twine. The ticket's top edge becomes a
  candy-stripe ribbon.
- **Your listing.** The "Your listing" stamp on a lot card uses the red
  marker (`StatusBadge variant="mine"`, already amended in change 1).
- **Locales.** New strings in en, de, es, hu and pl, plus a locale key-parity
  test.

Not in this change: the item page bid ticket and tear-off (change 3), the TV
route (change 4), landing and dashboard (change 5), and a stored lot-number
column (see design.md D6).

## Dependencies

- **Met on `origin/main`** (da31c51):
  - #75 (165353b, keyed channels);
  - #76 (e547e0e, "Hide bidders under one shared identity rule");
  - #77 (da31c51, the ITEM_CHOICE to ANONYMOUS data migration), so no legacy
    row can fail a details read with P2023.
- **Still required.** Change 1 (`bid-sheet-design-foundation`, local commit
  c4dd04f on base 3b22c30) must be merged with that `main` and published
  first. Its only predicted conflict is in `src/pages/auctions/[id]/index.tsx`.
- **Branch point.** Cut the implementation worktree from `main` once change 1
  is in. If change 1 is still unpublished, stack the worktree on change 1's
  branch after merging `origin/main` into it.

## Capabilities

### New Capabilities

- `paper-tickets`: the paper ticket, lot marker and bid ladder, and how they
  read in every theme and season.
- `auction-live-bids`: live bids on the auction page. Covers the auction
  channel broadcast, the details API's last bids and lot numbers, the header
  tally, the "Your bids" line, the connection indicator and the polling
  fallback.

### Modified Capabilities

None in `openspec/specs/`. The Christmas pieces are added as a new
requirement in `seasonal-theming` (introduced by change 1, not yet
archived).

## Impact

- **Server:**
  - `src/lib/services/realtime-channel.service.ts`: one publish to the item
    and auction channels.
  - `src/lib/services/bid.service.ts`: the publish call.
  - `src/lib/services/item.service.ts`: `getAuctionItemsForListPage` and a
    new lot-number helper.
  - `src/lib/bidder-visibility.ts`: a member-view bid projection.
  - `src/pages/api/auctions/[id]/details.ts`: types only.
- **Client:**
  - `src/pages/auctions/[id]/index.tsx`: subscription, SSR `channelKey`,
    toolbar.
  - `src/components/auction/AuctionOverviewHeader.tsx`: the tally.
  - `src/components/item/ItemCard.tsx` and `ItemListItem.tsx`.
  - New `src/components/paper/` (`Ticket`, `LotMarker`, `BidLadder`,
    `PaperDefs`).
  - New `src/components/auction/LiveBidsIndicator.tsx`.
  - New `src/lib/realtime/auction-bid-merge.ts`.
- **Styles:**
  - New `src/styles/paper.css`, imported from `globals.css`.
  - Season rules for tags and the ribbon in `src/styles/christmas.css`.
  - `src/pages/_app.tsx`: one mount line for `PaperDefs`.
- **Messages:** `common.json` and `auction.json` in all five locales.
- **Tests:**
  - New `src/i18n/messages-parity.test.ts` and `src/styles/paper.test.ts`.
  - Lot-number, member-view and merge unit tests.
  - A database-backed broadcast and details test.
- **Docs:**
  - Root `DESIGN.md`: paper ticket, lot marker, bid ladder and live
    sections.
  - `docs/content/developers/realtime.mdx` and `deploy/realtime/README.md`:
    the second channel on `bid:new`.
- **No** Prisma schema change or migration, and no new runtime dependency.
