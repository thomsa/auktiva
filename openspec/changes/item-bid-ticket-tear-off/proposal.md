# Proposal

## Why

The item page is where people bid, and today it fights them.

- On phones the bid form sits below the gallery, description, full bid
  history and discussions. The owner said "the bid is so much to the bottom
  it's annoying".
- A successful bid gives no visible confirmation beyond the numbers changing.
- The page mixes hardcoded English ("No end date", "Winner Contact",
  "Currency", "Min Increment", "Total Bids", `toLocaleDateString("en-US")`)
  with translated text.
- The "Highest" badge is `badge-primary`, so it turns cranberry in season.
  Status colours must never change in season.

The approved prototype (`prototypes/bid-sheet/item.html`) keeps the page on
normal sheets. It makes only "Place a bid" a paper ticket, because that is
the bidder's own ticket. Its stub is the bid form, and placing a bid tears
the stub off.

This is change 3 of the roadmap in
`openspec/changes/bid-sheet-design-foundation/design.md`. It reuses change
2's paper primitives.

## What Changes

- **Layout.** The item page is restyled on sheets: title block, gallery,
  description, a full bid history built from change 2's ladder rows, and
  discussions. The scroll container and the items sidebar stay.
- **Paper ticket.** "Place a bid" becomes a paper ticket.
  - Above the perforation: the current bid, the Live stamp, your standing,
    the deadline, and the details (currency, minimum step, total bids).
  - Below it, the stub is the bid form: serial "Nº 013" (the next bid's
    number), "Lot 07 · Your bid", the amount (scalar or denominations, as
    today), "Bid as anonymous" (per-bid auctions only, as today) and Place
    bid.
- **Tear sequence.** On an accepted bid a Framer Motion sequence runs:
  1. the ticket gives a little;
  2. the stub tears along one ragged line shared by both pieces;
  3. the torn stub, showing the typed amount and a "Bid placed" button, tips
     from its right corner and falls;
  4. the bid is written onto the bid history;
  5. a fresh stub slides out with the next serial and the new minimum.

  The result is also announced. Under reduced motion nothing animates and
  the bid simply lands.

- **Phones.**
  - The order is the title and photo, then the bid ticket, then the item
    details.
  - The deadline sits compact above the form.
  - A sticky bid bar sits above the tab bar while the form is off screen,
    with the current bid and a "Bid N+" button that jumps to the amount
    field.
- **Status colours.** "Highest" in the bid history becomes the green
  Highest stamp in every season. The bid panel's Live stamp keeps the shared
  pen Live stamp. The page gets change 2's green "Live bids" connection
  indicator.
- **Localisation.** Every hardcoded English string and en-US or
  browser-locale format on the item page moves to next-intl strings and
  formatters, in all five locales.
- **Clean-up.** The unused `BidForm.tsx`, `BidHistory.tsx` and
  `ItemSidebar.tsx` are removed, and the inline gallery moves into
  `ItemGallery.tsx`.

## Dependencies

- **Change 2 (`auction-lot-tickets-live-bids`) must be published first.**
  This change uses:
  - `Ticket` (`measure` mode), `TicketShadow`, `LotMarker`, `LadderRow`,
    `useLadderWrite`, `LiveBidsIndicator` and `paper.css`;
  - `getItemLotNumber`;
  - the parity test.
- **Parallel work.** Runs in parallel with changes 4 and 5, in its own
  worktree branched from change 2's result. It owns the item page files and
  `messages/*/item.json`, which neither of the others touches.
- **Currency change.** `auction-custom-currencies-and-rules` task 4.4 (bid
  display surfaces, including the item page) and task 5.1 (central
  formatting) are still open. This change formats every item-page amount
  through the existing `formatAuctionAmount` and `formatAuctionBidDisplay`.
  When that change resumes, the item-page part of 4.4 is done or rebased.

## Capabilities

### New Capabilities

- `item-bidding`: the item page's bid ticket, the tear-off confirmation, the
  phone order and sticky bid bar, the bid history marks, and the page's
  localisation.

### Modified Capabilities

None.

## Impact

- **Page:** `src/pages/auctions/[id]/items/[itemId].tsx` (layout, bid flow,
  SSR `lotNumber`).
- **Components:**
  - New `src/components/item/bid-ticket/`: `ItemBidTicket.tsx`,
    `useTearOff.ts`, `TornStub.tsx`, `StickyBidBar.tsx`, `tear-geometry.ts`
    and its test.
  - New `src/components/item/ItemBidHistory.tsx`.
  - `src/components/item/ItemGallery.tsx` (rewritten).
  - `src/components/item/index.ts`.
  - Deleted: `BidForm.tsx`, `BidHistory.tsx`, `ItemSidebar.tsx`.
- **Styles:** new `src/styles/item-ticket.css`, imported from `globals.css`.
- **Helpers:** new `src/lib/bid-minimum.ts` and its test.
- **Server:** `src/lib/services/item.service.ts` gets one call to change 2's
  `getItemLotNumber` in `getItemDetailPageData`.
- **Messages:** `messages/{en,de,es,hu,pl}/item.json`.
- **Docs:** root `DESIGN.md` (item page section).
- **No** API contract, realtime, schema or dependency change.
  `framer-motion` ^12.23 is already a dependency.
