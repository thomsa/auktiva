# Design

## Context

- **Reference.** These prototype files are read-only:
  - `prototypes/bid-sheet/index.html`: hero ticket, `.ruled` features,
    `.uses-grid`, `.steplist` with `data-ticket-label="STEP"`, `.results`
    winners table, close, `.site-foot`.
  - `prototypes/bid-sheet/dashboard.html`: `.tally`, ledger rows, `.acard`.
  - `assets/js/app.js`: `landingBid` (a scripted bid every 3.2 s with a
    pause button).
  - The prototype's English copy is **not** the source of copy. The owner's
    copy rules below are.
- **Landing today** (`src/pages/index.tsx`, 214 lines).
  - **Rendering.** Signed-in visitors are redirected to `/dashboard`.
    Sections render in this order: `Navbar`, `Hero`, `FeatureGrid`,
    `UseCases`, `HowItWorks`, `ImpactVisualization` (`ssr: false`),
    `CallToAction`, `Footer`.
  - **JSON-LD claims** (inline English): "no fees, no limits", "Unlimited
    auctions and items", and an invented `aggregateRating` of 5 from 1.
  - **`Hero.tsx`.** Badge, title and highlight, description, two CTAs, grey
    skeleton cards, the demo dialog with `/pictures/auktiva-demo.mp4`, and
    `PaperSnow`.
  - **`ImpactVisualization.tsx`.** An animated jar counting to `124500` with
    `toLocaleString("en-US")`, "+42" items, and donation copy.
  - **`HowItWorks.tsx`.** Renders `step1` to `step5`, while
    `sectionDescription` says "Four" in every locale.
  - **`CallToAction.tsx`.** `freeForever` ("100% free forever - no fees, no
    limits") and a hardcoded English `aria-label="Copy to clipboard"`.
  - **`seo.tsx`.** `SITE_DESCRIPTION` and `SITE_DESCRIPTION_SHORT` say
    "100% free … unlimited auctions … No fees, no limits" and "no fees
    ever".
- **`PRODUCT.md` rules.**
  - No payment processing, ever. "Nothing may imply that Auktiva collects or
    moves money."
  - Copy may say "free" now, but not "free forever", "no fees ever" or "no
    limits".
  - "450+ auctions" is the only usable figure. Users and value raised have
    not been provided.
  - Named organizations and quotes need the owner's approval.
  - Five locales, always.
- **Owner's copy rules (2026-11-29).**
  - "Bid sheet" is internal only.
  - The hero keeps `hero.title` and `hero.titleHighlight` unchanged in all
    locales.
  - Copy changes are limited to what `PRODUCT.md` requires.
- **Dashboard today** (`src/pages/dashboard.tsx`, 447 lines).
  - **Data.** One SWR call, `/api/user/dashboard`, returns `auctions`,
    `bidStats` (`totalBids`, `itemsBidOn`, `currentlyWinning`,
    `currencyTotals`), `bidItems` and `userItems`.
  - **Layout.** `HeaderSheet`, then a `StatsCard` grid (shown when
    `totalBids > 0`), then inline `UserItemCard` and `BidItemCard` rows
    (prices as `symbol + toFixed(0)`), then the `AuctionCard` grid.
  - **`StatsCard`** is also used by `history.tsx` and `results.tsx`, which
    stay untouched.
- **From change 2.** `Ticket`, `TicketShadow`, `LotMarker` (`label`,
  `index`), `BidLadder`, `LadderRow`, `useLadderWrite`, `paper.css` and the
  parity test.

## Goals / Non-Goals

**Goals:**

- The landing page and dashboard match the prototype's look, in both themes
  and in season.
- Every claim on the landing page is true under `PRODUCT.md`.
- No headline or copy changes beyond what the rules require.

**Non-Goals:**

- New marketing copy, testimonials, named organizations, or new figures
  beyond "450+ auctions".
- A public winners or stats API. The winners list is an example.
- Changing `StatsCard` for the history and results pages.
- Changing dashboard data or sort behaviour.

## Decisions

### D1. Copy changes, exactly

In `landing.json`, all five locales:

| Key                                 | Change                                                                                                                                                                                                                                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero.title`, `hero.titleHighlight` | Unchanged (a guard test pins the current values per locale).                                                                                                                                                                                                                                 |
| `hero.description`                  | Remove only the "100% free" qualifier and the closing "No fees, no limits." sentence. en: "Open-source auction platform for charity events, fundraisers, and personal use. Perfect for yearly decluttering, garage sales, or selling items to friends." Other locales trim the same clauses. |
| `cta.freeForever`                   | Removed, along with its render.                                                                                                                                                                                                                                                              |
| `howItWorks.sectionDescription`     | "Four" becomes "Five" (de "Fünf", es "Cinco", hu "Öt", pl "Pięć"). The rest is unchanged.                                                                                                                                                                                                    |
| `impact.*`                          | Removed.                                                                                                                                                                                                                                                                                     |
| `winners.*`                         | New (D4).                                                                                                                                                                                                                                                                                    |
| `hero.example.*`                    | New (D3).                                                                                                                                                                                                                                                                                    |
| `cta.copyCommand`, `cta.copied`     | New, replacing the hardcoded English aria-label.                                                                                                                                                                                                                                             |

- **Kept as they are.** `hero.startAuction` and `cta.getStarted` ("Start
  Free Auction") and `cta.description` ("completely free … no fees") stay.
  They describe the present, which `PRODUCT.md` allows, and changing them is
  not required.
- **Spelling.** The de `howItWorks.step4.description` typo "Kümmmere"
  becomes "Kümmere". This is a spelling fix, not a copy change.
- **`seo.tsx` and the landing JSON-LD.** `SITE_DESCRIPTION` and
  `SITE_DESCRIPTION_SHORT` drop "unlimited auctions", "No fees, no limits"
  and "no fees ever". The JSON-LD drops "no limits", the "Unlimited
  auctions and items" feature and the invented `aggregateRating`. It keeps
  the open-source and no-payment-processing statements. These are the same
  `PRODUCT.md` claims in search results. The owner confirmed this clean-up.
- **Figures.** The owner confirmed that no new figure is added. "450+
  auctions" stays the only figure copy may ever use, and this change does
  not add it to the page.

### D2. Section system

- **Wrap.** Each section is a `screen` block with a 1280px wrap and the
  change 1 gutter. Sections alternate between the desk and white sheets.
- **Type.** Headings are Libre Franklin 900 at
  `clamp(28px, 3.4vw, 40px)`.
- **No legacy styling.** No gradients, raw Tailwind palette colours
  (`yellow-500`, `emerald-500`) or blurred blobs. The last blob markup goes
  with the old `Hero`.
- **Features** (`FeatureGrid`). A ruled two-column list. Each row has a
  pen-wash icon tile, a title and a description, from the existing keys.
- **Use cases** (`UseCases`). Four sheets. Each has a 3:2 photo (D6) and the
  existing title and description keys.
- **Steps** (`HowItWorks`). One sheet with a perforated top.
  - The five steps are numbered with `LotMarker` (`label`:
    `landing.howItWorks.stepLabel`, "STEP"; de "SCHRITT", es "PASO",
    hu "LÉPÉS", pl "KROK"), which becomes a kraft tag in season.
  - The pulsing skeleton mock is removed.
- **Call to action.** The heading and description, the primary CTA, and the
  self-host block with its install command. The copy button gets a
  translated label and a "Copied" state announced politely.
- **Landing navbar** (`Navbar.tsx`).
  - It uses the change 1 marker-ring brand mark with `BrandSprig`.
  - Sheet bar, hairline bottom, links at 14px 600, language switcher and
    theme toggle.
  - The phone menu button has `aria-expanded` and an "Open menu" / "Close
    menu" label from existing or new `nav` keys. Focus moves into the menu,
    and Escape closes it.
  - `SeasonGarland` stays mounted under it.
- **Footer** (`Footer.tsx`). The brand, the description (existing
  `footer.description`), Resources and Legal columns, the "©" line and
  "Designed and built by", plus a "Photo credits" link (D6).

### D3. Hero and its example ticket

- **Left column.** It keeps the current headline markup: the title, plus the
  highlight in a red-marker underline stroke (`.mk`). The red marker is
  allowed here as emphasis on the brand's single hero line. This is the one
  documented exception, and it is added to the Red Marker Rule in
  `DESIGN.md`. Below the headline:
  - the description;
  - the CTAs: "Start Free Auction" (primary, to `/register`) and "View on
    GitHub";
  - the existing "Show me a demo" button, which opens the existing video
    dialog;
  - the version badge, small, above the title.
- **Right column.** `HeroExampleTicket`:
  - **Structure.** `TicketShadow`, then `Ticket cut="card"` with
    `LotMarker size="lg" number={12}`, the example item name
    (`hero.example.itemName`) and "Example auction"
    (`hero.example.auctionLabel`). Then a 16:9 photo (D6), `Ticket.Tear`,
    `BidLadder`, and a footer with the bid count and closing time.
  - **Names.** The bidder names are a fixed sample list ("Anna R.", "Peter
    H.", "Jonas W.", "Márta K."). One scripted bid is anonymous and renders
    "Anonymous", so the example follows the member view.
  - **Amounts.** Formatted with `Intl.NumberFormat` for the locale, in EUR.
  - **Accessible name.** The ticket's `aria-label` is
    `hero.example.ariaLabel` ("Example auction item").
- **Script.**
  - Every 3.2 s, write the next sample bid with `useLadderWrite`.
  - **Pause.** A pause/play toggle (`hero.example.pause` and `play`,
    `aria-pressed`) meets WCAG 2.2.2.
  - **Stops when not seen.** It stops while the ticket is off screen
    (IntersectionObserver) or the tab is hidden.
  - **Reduced motion.** It never starts, and the ticket shows a static
    three-bid state.
  - The sequence is deterministic, so SSR renders the initial state.
- **Season.** `PaperSnow` renders inside the hero, not under reduced motion.
  The kraft tag replaces the marker.

### D4. Winners list

`WinnersList` replaces `ImpactVisualization`.

- **Copy.** The heading and lead are new keys:
  - en heading: "A winners list everyone can check".
  - en lead: "Every lot, its winner and the winning bid, timestamped. Export
    it as CSV or JSON and settle up offline, at the school office, the
    church hall or over coffee."
  - It states results and offline settlement, and says nothing about money
    passing through Auktiva.
- **Example table.** Captioned "Example" (`winners.caption`). It has six
  rows with lot, item, winner and winning bid. The winner column is hidden
  under 640px.
  - One row has no bids ("No bids", "–").
  - Item names are translated keys. Winner names come from the sample list.
    One winner is "Anonymous".
  - No organization name appears.
- **Actions.** The prototype's Export buttons become a non-interactive note,
  "Results export as CSV or JSON" (`winners.exportNote`). That is true of
  `/api/auctions/[id]/export` today. There is no fake button.
- **No motion.** The section is static.

`ImpactVisualization.tsx` is deleted, along with its dynamic import and the
`landing.impact` keys. `framer-motion` is then no longer imported by the
landing page.

### D5. Dashboard

- **`dashboard-tally.ts`** has a pure
  `buildDashboardTally({ bidStats, bidItems })`. It returns `totalBids`,
  `itemsBidOn`, `currentlyWinning` and `currencyTotals`, sorted by amount.
  The values are the same as today, including today's semantics:
  `currentlyWinning` counts ended items where the user leads, and the
  totals sum every bid. The existing labels stay. It is unit-tested.
- **`DashboardTally`.** A `dl` inside the existing `HeaderSheet`, under the
  welcome line.
  - It has four cells on a 2px ink rule: Total bids, Total bid amount (one
    figure per currency on one line), Items bid on, and Currently winning
    in green.
  - It uses the prototype's `.tally` metrics, 2×2 under 640px, from the
    existing `dashboard.stats.*` keys.
  - It shows only when `totalBids > 0`, as the stats grid did.
- **`BidRow`** (Your active bids). A ruled ledger row with:
  - a 56px thumbnail, the item name and auction name;
  - the stamp from `getBidStatus`;
  - the user's position amount in pen with tabular figures, formatted with
    `formatAuctionAmount` instead of `toFixed(0)`;
  - the whole row as one link with a pen focus ring.
- **`ListingRow`** (My listings). The same structure, with Draft and Ended
  stamps and the bid count.
- **`SortDropdown`** usage and the empty states are unchanged.
- **`AuctionCard`.** A sheet card following the prototype's `.acard`:
  - a 16:9 photo, greyscale when ended;
  - the role stamp top-left and the Ended stamp top-right;
  - the name at 18px 900 and the 2-line description;
  - a footer with item and member counts, and the closing time in red
    marker (or "Ended" in navy);
  - the props are unchanged, and it still links to results when ended.
- The `StatsCard` import leaves `dashboard.tsx`. The component stays for the
  history and results pages.

### D6. Photographs

The prototype uses Wikimedia Commons stand-ins (CC BY-SA, CC BY and CC0;
listed in its README) for the hero ticket and the four use cases. Shipping
them needs attribution.

- **Chosen by the owner.** Copy the five WebP files used (quilt, honey, balance bike,
  lace, lens) into `public/pictures/landing/`, keeping the prototype's
  960px variants. Add a `/credits` page that lists each author, title and
  licence, with a "Photo credits" footer link. The `credits` strings ship
  in all five locales.
- **Swapping later.** When the owner supplies real auction photos, they
  replace these files and the credits shrink.
- _Rejected alternative:_ no photos, with icon tiles for the use cases and
  an existing asset or placeholder in the hero ticket.

### D7. Guard test

New `src/i18n/landing-claims.test.ts`:

- **Headline pinned.** `landing.hero.title` and `titleHighlight` equal the
  values on the base commit in every locale (snapshot constants in the
  test).
- **Removed keys.** No locale has `landing.cta.freeForever` or
  `landing.impact`.
- **No forbidden phrases.** No value in any `landing.json` or in
  `seo.tsx`'s exported descriptions contains, case-insensitively, "free
  forever", "no limits", "unlimited", "no fees ever", "bid sheet" or
  "raised".
- **Five steps.** The en `howItWorks.sectionDescription` mentions five
  steps, and the `HowItWorks` step list has five entries.

## Risks / Trade-offs

- **Translators' tone in the trimmed descriptions.** → The trim removes
  clauses only. Each locale is reviewed by reading it back in browser QA.
- **Red marker on the hero highlight.** This could be seen as breaking the
  Red Marker Rule. → The owner confirmed it as a documented single
  exception, matching the approved prototype.
- **Photo licences** (D6). → The credits page lists every author, title and
  licence.
- **SEO text changes affect search snippets.** → They only remove claims, and
  `PRODUCT.md` requires that.
- **Dashboard tally semantics** ("Currently winning" includes ended items).
  → Unchanged from today and out of scope. It is noted for a later data fix.

## Migration Plan

- This is copy and UI only.
- Removed message keys have no other readers (checked by grep in task 1.2).
- Rollback is a revert.

## Decisions confirmed by the owner (2026-11-29)

- **Photographs:** the licensed Wikimedia stand-ins, with a `/credits` page
  and a footer link (D6).
- **SEO and JSON-LD:** the false claims and the invented rating are removed
  in this change (D1).
- **Figures:** no new figure; "450+ auctions" is the only one copy may use
  (D1).
- **Hero highlight:** it keeps the red-marker stroke as a documented single
  exception (D3).
