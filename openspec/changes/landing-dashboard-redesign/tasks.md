# Tasks

Dependencies and parallelism:

- **Group 0** prepares the base: change 2 is published, and this change gets
  its own worktree.
- **Group 1** (copy, strings and the guard test) fixes the contracts first.
- After group 1, the landing work (groups 2 and 3) and the dashboard work
  (group 4) touch disjoint files and can run in parallel. Within the
  landing, group 2 (hero and chrome) and group 3 (body sections) are also
  disjoint, except `src/pages/index.tsx`, which group 3 owns.
- **Group 5** is integration and browser QA.
- **Parallel with changes 3 and 4.** This change runs alongside them in
  separate worktrees. It owns:
  - the landing page, `seo.tsx`, the dashboard and `AuctionCard.tsx`;
  - `messages/*/landing.json`, `messages/*/dashboard.json` and the footer
    keys in `messages/*/common.json`.

  It shares only the root `DESIGN.md` (its own sections) and the import list
  in `globals.css`.

Prerequisites:

- Change 2 (`auction-lot-tickets-live-bids`) is published.
- The owner confirmed D1 (the SEO and JSON-LD clean-up, and no new figure)
  and D6 (the Wikimedia stand-ins with a `/credits` page and footer link) on
  2026-11-29. This is met.
- Node from `.nvmrc`, `npm ci`, `npm run db:generate`, and a local SQLite
  database seeded with `npm run seed:test-db`, plus a member with bids in
  two currencies, listings and ended auctions.
- The prototype on port 4321 for reference. Do not edit `prototypes/`,
  `.impeccable/`, `.taste-skill/` or `.claude/`. Copy photographs out of
  `prototypes/bid-sheet/assets/img/` only into `public/pictures/landing/`.

UI note: groups 2 to 4 change components, styles and layout. Per AGENTS.md,
each developer loads `design-taste-frontend` before editing UI code and
names the guidance applied. The prototype is the look; the owner's copy
rules in design.md D1 bind every string.

Verification follows the two tiers in `AGENTS.md` on `main`:

- **Checkpoint, after each task:** only that task's unit tests
  (`npx tsx --test <files>`) and `npx eslint <changed-files>`, plus
  `npx tsc --noEmit` when exported types or signatures change. The browser
  and visual checks named in a task are its acceptance criteria for the final
  gate's single `browser-qa` session, not checkpoint runs.
- **Final gate (group 5), once on the integrated commit:** `qa` runs
  `npm run lint`, `npx tsc --noEmit` and `npm test`, while `browser-qa` runs
  every journey in one session against `npm run build` and `next start`, in
  parallel on the same SHA.
- **Setup:** run `npm ci` only when `node_modules` is missing or
  `package-lock.json` changed, and `npm run db:generate` once per worktree.
- **Code:** source code gets no inline comments or JSDoc.

## 0. Base

- [x] 0.1 Create the worktree from the published change 2 commit, and record its path, branch and base. Verify with `git rev-parse --show-toplevel`, and that `LotMarker` accepts `label` and `src/i18n/messages-parity.test.ts` passes.

## 1. Copy, strings and guard

Owner files:

- `messages/{en,de,es,hu,pl}/landing.json` and `dashboard.json`
- `messages/{en,de,es,hu,pl}/common.json` (the footer and `credits` keys only)
- `src/components/common/seo.tsx`
- `src/i18n/landing-claims.test.ts` (new)

- [x] 1.1 Write `landing-claims.test.ts` per design.md D7, pinning the current `hero.title` and `hero.titleHighlight` values from the base commit for all five locales. It should fail on the base for the expected reasons: `freeForever`, `impact`, "no limits" and "Four". Verify with `npx tsx --test src/i18n/landing-claims.test.ts` and record the failing assertions.
- [x] 1.2 Apply the D1 table in all five locales: trim `hero.description`, remove `cta.freeForever` and `impact.*`, change "Four" to "Five", and fix the de typo. Add `hero.example.*`, `winners.*`, `howItWorks.stepLabel`, `cta.copyCommand`, `cta.copied`, `credits.*` and the footer link (D6). Clean `seo.tsx`'s two descriptions. Verify with `grep -rn "freeForever\|landing.impact\|t(\"impact" src` returning nothing, and with `npx tsx --test src/i18n/landing-claims.test.ts src/i18n/messages-parity.test.ts` passing (landing-page: "No forbidden claims", "English hero", "Other locales").

## 2. Hero, navbar and footer

Owner files:

- `src/components/landing/Hero.tsx` and `HeroExampleTicket.tsx` (new)
- `src/components/landing/Navbar.tsx` and `Footer.tsx`
- `src/styles/landing.css` (new) and its import line in `globals.css`
- `public/pictures/landing/*` and `src/pages/credits.tsx` (D6, new)

Starts after group 1.

- [x] 2.1 Rebuild `Hero` per D3: the kept headline with the marker stroke, the trimmed description, the CTAs, the demo dialog, the badge, `HeroExampleTicket` (sample bids every 3.2 s, pause and play, stopping off screen and in hidden tabs, static under reduced motion, an anonymous sample line), `PaperSnow` and season tags. Verify at 375px, 1280px and 1600px in light and dark, with the season on and off, under reduced motion and with the keyboard on the pause control (landing-page: "Watching the example", "Pausing", "Reduced motion").
- [x] 2.2 Restyle the landing `Navbar` (brand mark and sprig, links, language and theme controls, an accessible phone menu) and `Footer` per D2, and add `/credits` and the photos (D6). Verify the phone menu by keyboard at 375px, all footer links, and that `/credits` lists every photo's author, title and licence in all five locales (landing-page: "Phone menu", "Footer").

## 3. Body sections

Owner files:

- `src/pages/index.tsx` (section order and JSON-LD)
- `src/components/landing/FeatureGrid.tsx`, `UseCases.tsx`, `HowItWorks.tsx`, `CallToAction.tsx` and `WinnersList.tsx` (new)
- Deletion of `src/components/landing/ImpactVisualization.tsx`

Starts after group 1.

- [x] 3.1 Restyle `FeatureGrid`, `UseCases` and `CallToAction` per D2 (the translated copy button with a polite "Copied", no `freeForever`). Rebuild `HowItWorks` with five `LotMarker` steps labelled "STEP". Verify in all five locales at 375px and 1280px, with the season on for the step tags (landing-page: "Five steps", "Steps in season").
- [x] 3.2 Add `WinnersList` per D4, replace `ImpactVisualization` in `index.tsx`, delete the component, and clean the JSON-LD per D1. Verify with `grep -rn "ImpactVisualization\|124500\|aggregateRating" src` returning nothing, by reading the rendered JSON-LD in the browser, and at 375px that the table needs no horizontal scroll (landing-page: "Winners section", "Narrow screen", "Search metadata", "Settlement wording").

## 4. Dashboard

Owner files:

- `src/pages/dashboard.tsx`
- `src/components/dashboard/DashboardTally.tsx`, `BidRow.tsx`, `ListingRow.tsx`, `dashboard-tally.ts` and its test (new)
- `src/components/auction/AuctionCard.tsx`

Starts after group 1.

- [x] 4.1 Add `buildDashboardTally` per D5, with tests for no bids, one currency, two currencies sorted, and values equal to today's `bidStats`. Verify with `npx tsx --test src/components/dashboard/dashboard-tally.test.ts`.
- [x] 4.2 Replace the stats grid with `DashboardTally` in the `HeaderSheet`, the inline rows with `BidRow` and `ListingRow`, and restyle `AuctionCard` per D5. Verify with a member who has bids in two currencies, listings, drafts and ended auctions, at 375px and 1280px in light and dark and in season, by keyboard, and with `grep -n "toFixed(" src/pages/dashboard.tsx src/components/dashboard` returning nothing (dashboard-overview: every scenario).

## 5. Integration and verification

Runs on the combined result, with its own port and SQLite database.

- [x] 5.1 Final gate on the integrated commit. `qa` runs `npm run lint`, `npx tsc --noEmit`, `npm test` and `npx prettier --check` on the changed files. In parallel on the same SHA, `browser-qa` runs task 5.2 in one session against `npm run build` and `next start`. Report the SHA, each command with its result, and any baseline failures on change 2's commit.
- [x] 5.2 Browser QA of the landing page signed out and the dashboard signed in. Cover light, dark and system themes; the season on and off; 375px, 768px, 1280px and 1600px; reduced motion; keyboard only; and the `en`, `de`, `es`, `hu` and `pl` locales, reading each trimmed description back. Check every landing-page and dashboard-overview scenario, with screenshots per state, and run Lighthouse on the landing page, reporting CLS and LCP.
- [x] 5.3 Append the Landing and Dashboard sections to the root `DESIGN.md`, document the hero marker-stroke exception in the Red Marker Rule, and remove the remaining "arriving in later changes" notes. Verify that `npx prettier --check DESIGN.md` passes and the text matches the shipped CSS.

## Workflow follow-up

- Hand the verified commit to `publisher` after the final gate passes on the same SHA.
- After all five changes ship, archive them in order (1 to 5) so the `visual-design-system`, `app-chrome`, `seasonal-theming`, `paper-tickets` and later specs land in `openspec/specs/`.

## Gate record

- Worktree `.claude/worktrees/landing-dashboard`, branch
  `claude/landing-dashboard`, base 0366f56 (change 2 on change 1 and
  `origin/main` da31c51). Groups 2, 3 and 4 ran in parallel in the
  `landing-dashboard-hero`, `-body` and `-dash` worktrees from group 1's
  65177af, and were merged in a24d8cc and ccaa758. Task 5.3 is fe56b71.
- First gate on fe56b71: `qa` passed (`npm run lint` 0 errors and 6 existing
  `no-img-element` warnings, `npx tsc --noEmit` clean, `npm test` 639/639,
  `npx prettier --check --end-of-line auto` clean on the changed files,
  `npm run build` OK). `browser-qa` passed 108 states (light, dark and
  system; season on and off; 375, 768, 1280 and 1600) plus reduced motion,
  keyboard, five locales, SEO and JSON-LD, and `/credits`. Minor findings:
  a 3.5px ladder jump on each sample bid (CLS 0.04), the Left role stamp's
  lost icon, the tally's `itemsBidOn` fallback, the step-count guard, the
  public photo README wording and a dangling `aria-controls`.
- Fixes in 0ad1f22 and 987492b. Gate rerun on 987492b: `npm run lint` 0
  errors, `npx tsc --noEmit` clean, `npm test` 640/640, prettier clean, and
  `npm run build` passed in the browser pass. The touched journeys pass (hero
  ladder, phone menu, Left card, README, console); the others carry forward
  from fe56b71.
- Lighthouse was not installed, so CLS and LCP were measured with
  PerformanceObserver over CDP, three cold runs each: at 1280, CLS 0.003 to
  0.004 and LCP 179 to 852 ms; at 375, CLS 0 and LCP 151 to 291 ms on cold
  loads with the ticket below the fold. With the ticket in view, each sample
  bid still shifts the ladder rows by about 0.006 at 375 and 0.0015 at 1280.
- No check failed on either gate, so no baseline run on 0366f56 was needed.
- The hidden-tab pause (`visibilitychange`) was confirmed by code review only;
  the browser runs covered the off-screen pause.
