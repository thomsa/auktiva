# Proposal

## Why

The landing page and the dashboard are the last surfaces still in the old
look.

- **The landing page shows things that are not true**, against `PRODUCT.md`:
  - an invented $124,500 "impact" counter with donation framing;
  - "100% free … No fees, no limits" and "100% free forever" claims;
  - "Four simple steps" above five rendered steps;
  - search metadata with "no limits", "unlimited auctions" and an invented
    5-star rating.
- **The dashboard** still uses gradient stat cards and generic list rows.

The approved prototype (`prototypes/bid-sheet/index.html`, `dashboard.html`)
redesigns both. The hero's example item becomes a paper ticket, a winners
list replaces the impact counter, and the dashboard gets a tally, ledger rows
and sheet auction cards.

This is change 5, the last of the roadmap in
`openspec/changes/bid-sheet-design-foundation/design.md`.

## What Changes

- **Landing sections** in the new look: hero, features, use cases, steps, a
  new winners-list section, the call to action, and the landing navbar and
  footer.
- **Hero.**
  - It keeps its headline unchanged in every locale: "Free Auction
    Platform" / "Simple and Social" (`landing.hero.title` and
    `titleHighlight`).
  - Its live example item is a paper ticket (change 2's `Ticket`,
    `LotMarker` and `BidLadder`). A scripted bid is written onto it every
    3.2 s, with a pause button, and none under reduced motion.
  - The demo video button stays.
  - Change 1's paper snow and garland are placed on the new hero.
- **Winners list.** It replaces `ImpactVisualization` and its invented
  figures. It is a static, clearly labelled example table (lot, item,
  winner, winning bid, and one lot with no bids) and says results are
  exported and settled offline.
- **Steps.** "Four simple steps" becomes "Five simple steps" in all
  locales, matching the five rendered steps. Steps are numbered with change
  2's lot marker, labelled "STEP", which becomes a kraft tag in season.
- **Copy.** Changes only what `PRODUCT.md` requires:
  - drop "100% free … No fees, no limits" from the hero description;
  - drop the `cta.freeForever` line;
  - remove the impact copy;
  - remove "no limits", "unlimited" and "no fees ever" claims and the
    invented rating from the search metadata (`seo.tsx` and the landing
    JSON-LD).
- **Figures and wording.** "450+ auctions" is the only figure the page may
  use. User-facing copy never says "bid sheet", and nothing implies Auktiva
  collects money.
- **Dashboard.**
  - A header tally inside the existing `HeaderSheet`: Total bids, Total bid
    amount per currency, Items bid on, Currently winning. It replaces the
    stat-card grid.
  - "Your active bids" and "My listings" become ruled ledger rows with
    stamps and amounts in pen.
  - `AuctionCard` becomes a sheet card with photo stamps and a red-marker
    closing time.
- **Locales.** All new and changed strings in en, de, es, hu and pl, with a
  claims guard test.

## Dependencies

- **Change 2 (`auction-lot-tickets-live-bids`) must be published first.**
  This change uses `Ticket`, `TicketShadow`, `LotMarker` (with its `label`
  prop), `BidLadder`, `useLadderWrite` and the parity test.
- **Parallel work.** Runs in parallel with changes 3 and 4, in its own
  worktree. It owns:
  - `src/pages/index.tsx` and `src/components/landing/*`;
  - `src/components/common/seo.tsx`;
  - `src/pages/dashboard.tsx` and `src/components/auction/AuctionCard.tsx`;
  - `messages/*/landing.json`, `messages/*/dashboard.json` and
    `messages/*/common.json` (footer keys).

  Neither change 3 nor change 4 touches these.

## Capabilities

### New Capabilities

- `landing-page`: what the public landing page shows and the copy rules it
  must keep.
- `dashboard-overview`: the signed-in dashboard's tally, rows and auction
  cards.

### Modified Capabilities

None.

## Impact

- **Landing:**
  - `src/pages/index.tsx` (sections and JSON-LD);
  - `src/components/landing/Hero.tsx`, `FeatureGrid.tsx`, `UseCases.tsx`,
    `HowItWorks.tsx`, `CallToAction.tsx`, `Navbar.tsx`, `Footer.tsx`;
  - new `WinnersList.tsx` and `HeroExampleTicket.tsx`;
  - deleted `ImpactVisualization.tsx`.
- **SEO:** `src/components/common/seo.tsx`.
- **Dashboard:**
  - `src/pages/dashboard.tsx`;
  - new `src/components/dashboard/DashboardTally.tsx`, `BidRow.tsx`,
    `ListingRow.tsx`, and `dashboard-tally.ts` with its test;
  - `src/components/auction/AuctionCard.tsx`.
- **Photos (D6, confirmed by the owner):**
  - landing photographs under `public/pictures/landing/`;
  - a credits page `src/pages/credits.tsx`, with strings in all five
    locales.
- **Messages:**
  - `messages/{en,de,es,hu,pl}/landing.json` and `dashboard.json`;
  - `common.json`: only the footer keys and the photo-credits link (D6).
- **Styles:** new `src/styles/landing.css`, imported from `globals.css`.
- **Tests:** new `src/i18n/landing-claims.test.ts` and
  `src/components/dashboard/dashboard-tally.test.ts`.
- **Docs:** root `DESIGN.md` (Landing and Dashboard sections, and removing
  the last "arriving in later changes" notes).
- **No** API, realtime, schema or dependency change.
