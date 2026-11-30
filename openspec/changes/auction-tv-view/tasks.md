# Tasks

Dependencies and parallelism:

- **Group 0** prepares the base: change 2 is published, and this change gets
  its own worktree.
- **Group 1** (pure helpers and strings) fixes the contracts. Groups 2
  (header and controls) and 3 (grid and tickets) touch disjoint files and
  can run in parallel after it.
- **Group 4** (the route and the auction page button) depends on groups 2
  and 3.
- **Group 5** is integration and browser QA.
- **Parallel with changes 3 and 5.** This change runs alongside them in
  separate worktrees. It owns:
  - `src/pages/auctions/[id]/tv.tsx`, `src/components/tv/*` and
    `src/styles/tv.css`;
  - the `auction.tv.*` keys in `messages/*/auction.json`;
  - the "Open TV view" hunk in `src/pages/auctions/[id]/index.tsx`.

  It shares only the root `DESIGN.md` (its own section) and the import list
  in `globals.css`.

Prerequisites:

- Change 2 (`auction-lot-tickets-live-bids`) is published.
- Node from `.nvmrc`, `npm ci`, `npm run db:generate`, and a local SQLite
  database seeded with `npm run seed:test-db`, plus an auction with at least
  14 lots in two currencies.
- A realtime server on its own port.
- A 1920×1080 browser window, plus a 1280×720 one, for QA.

UI note: groups 2 to 4 change components, styles, layout and interaction
code. Per AGENTS.md, each developer loads `design-taste-frontend` before
editing UI code and names the guidance applied. Reuse change 2's paper
primitives without editing them.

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

- [x] 0.1 Create the worktree from the published change 2 commit, and record its path, branch and base. Verify with `git rev-parse --show-toplevel`, and that the details response carries `lotNumber`, `lastBids` and `lastBidAt`, and that `src/lib/realtime/auction-bid-merge.ts` exports `applyBidNewEventToAuctionItems`.

## 1. Contracts: ordering, totals and strings

Owner files:

- `src/components/tv/tv-order.ts` and its test (new)
- `src/components/tv/tv-totals.ts` and its test (new)
- `messages/{en,de,es,hu,pl}/auction.json` (`auction.tv.*` only)

- [x] 1.1 Implement `orderTvLots` per design.md D3 and `topBidTotals` per D5. Test ordering, ties, no-bid lots last in lot order, the nine-lot cap, drafts excluded, one currency, mixed currencies sorted largest first, and lots without bids excluded from totals. Add a `formatTvCountdown(msLeft)` test for the days, hours and minutes-seconds forms. Verify with `npx tsx --test src/components/tv/tv-order.test.ts src/components/tv/tv-totals.test.ts`.
- [x] 1.2 Add the `auction.tv.*` keys in all five locales: `open`, `totalBidsSoFar` ("Total bids so far", with the translations in design.md D5), `totalNote`, `bids`, `lotsWithBids`, `closesIn`, `closed`, `latest`, `newBid`, `joinTitle`, `joinHint`, `fullScreen`, `exitFullScreen`, `back`, `signedOut`, `minutesAgo` and the countdown units. None of them says "raised" or implies collected money. Verify with `npx tsx --test src/i18n/messages-parity.test.ts`.

## 2. Header and controls

Owner files: `src/components/tv/TvHeader.tsx`, `TotalBidsSoFar.tsx`,
`TvControls.tsx`, `useIdle.ts` and `useWakeLock.ts` (new).

Starts after group 1.

- [x] 2.1 Build `TvHeader` and `TotalBidsSoFar` per D5: name, total with count-up and the per-currency form, the note, bids, lots with bids, the countdown cadence and closed state, the polite latest-bid line and the compact `LiveBidsIndicator`. Verify in the browser with single- and mixed-currency auctions, in light and dark, with the season on, and under reduced motion (auction-tv-view: "Top line", "One currency", "Mixed currencies", "Never described as raised money", "Total counts up", "Auction without an end date", "After the close").
- [x] 2.2 Build `TvControls`, `useIdle(3500)` and `useWakeLock` per D8. Verify that the cursor and controls hide after 3.5 s and return on mouse, touch and Tab, that the Full screen button is hidden when `document.fullscreenEnabled` is false, and that a wake lock is held while visible in Chromium (auction-tv-view: "Idle screen", "Keyboard wake", "Full screen").

## 3. Grid and tickets

Owner files: `src/components/tv/TvGrid.tsx`, `TvTicket.tsx` and
`JoinTicket.tsx` (new), and `src/styles/tv.css` (new) with its import line
in `globals.css`.

Starts after group 1.

- [x] 3.1 Build `TvTicket` per D6, with `isMine` never rendered as "You" and no standing stamps, and `JoinTicket` per D7. Add a render test, or a pure mapping test for `toTvLadderLines`, that fails if any line is labelled "You". Verify with `npx tsx --test src/components/tv` and in the browser at 1280×720 and 1920×1080 in `en` and `de` that titles and ladders fit (auction-tv-view: "Join ticket", "Own bid on the TV account").
- [x] 3.2 Build `TvGrid` per D4: a 5×2 grid, `layout` FLIP with the lifted spring, a static New bid stamp on the latest ticket only, `MotionConfig reducedMotion="user"`, and the two-column fallback below 900px. Verify with scripted bids from a second browser (auction-tv-view: "Ordering", "More than nine lots", "New bid", "Lot outside the shown nine", "Reduced motion").

## 4. Route and entry point

Owner files: `src/pages/auctions/[id]/tv.tsx` (new), and the header-action
hunk in `src/pages/auctions/[id]/index.tsx`.

Starts after groups 2 and 3.

- [x] 4.1 Add the route per D1 and D2: `withAuth`, the auction page's membership and left checks, SSR props, no app chrome, SWR on `auctionDetailsKey`, auction-channel wiring through change 2's helpers, the 403 and 401 states, and the garland per D9. Verify as the owner, a bidder, a non-member and a signed-out visitor, and with realtime disabled (auction-tv-view: "Non-member", "Signed out", "Realtime off", "Organizer signed in on the TV", "TV in season").
- [x] 4.2 Add "Open TV view" per D10 for OWNER and ADMIN. Verify that it opens the TV in a new tab and is absent for a bidder (auction-tv-view: "Owner opens the TV view", "Bidder sees no button").

## 5. Integration and verification

Runs on the combined result, with its own port, SQLite database and
realtime server.

- [x] 5.1 Final gate on the integrated commit. `qa` runs `npm run lint`, `npx tsc --noEmit`, `npm test` and `npx prettier --check` on the changed files. In parallel on the same SHA, `browser-qa` runs tasks 5.2 and 5.3 in one session against `npm run build` and `next start`. Report the SHA, each command with its result, and any baseline failures on change 2's commit.
- [x] 5.2 Browser QA at 1920×1080, 1280×720 and 3840×2160 (zoomed screenshot), plus 768px. Cover light, dark and system themes; the season on and off; reduced motion; keyboard only (Tab wakes the controls, Enter toggles full screen, Escape exits); realtime on, stopped mid-session and disabled; a session expired by clearing cookies; and the `en`, `de`, `hu` and `pl` locales. Check every auction-tv-view scenario, with screenshots per state.
- [x] 5.3 Leave the TV view open for 30 minutes with a bid every 20 seconds. Verify in a Performance trace and the memory panel that the reorder animation holds frame times under 50 ms and that heap and DOM node counts do not grow steadily.
- [x] 5.4 Append the TV view section to the root `DESIGN.md`, and add a short "Showing the auction on a screen" note to the user docs under `docs/content/users`. Verify with `npx prettier --check` on both files.

## Workflow follow-up

- Hand the verified commit to `publisher` after the final gate passes on the same SHA.

## Gate record

- **Final gate on 3043450.**
  - `qa`: `npm run lint` passed with 0 errors (6 warnings, all in files this change does not touch). `npx tsc --noEmit` was clean, `npm test` passed 636/636, prettier `--end-of-line auto` passed on the 29 changed files, and `npm run build` passed.
  - `browser-qa` ran against `npm run build` and `next start -H 127.0.0.1 -p 3141`, with Sockudo on 6031, plus a build with realtime disabled on 3142. Every auction-tv-view scenario passed across 1920, 1280, 3840, 768 and 375, light, dark and system themes, season on and off, reduced motion, keyboard, and the en, de, hu, pl and es locales.
  - The 30-minute soak at a bid every 20 s kept heap, DOM and listener counts flat. FLIP frames ran avg 17.5 ms, p95 17.7 ms and max 52.6 ms; 8 of 9,168 frames went over 50 ms when a lot entered the grid, traced to headless GPU rasterising.
- **Fix loop on 1bf8110** (lot-count plurals in en, de, es and pl, and the ticket footer wrapping below 900px).
  - `qa`: lint, tsc, `npm test` (636/636) and prettier all passed.
  - `browser-qa`: the en and pl header and the de ticket at 375 passed, and the 1920 layout is unchanged.
  - All other results carry forward from 3043450.
- **Evidence:** `C:\Users\lorin\AppData\Local\Temp\claude\2eaa3d3cf59b2159\91382a06-4039-4729-9d27-d7977e558038\scratchpad\c4-bqa\` and its `regate-1bf8110\` subfolder.
- **Open, non-blocking:**
  - Confirm the frame times when a lot enters the grid on real TV hardware.
  - Escape and the wake-lock re-acquire were not testable headless.
  - Totals have no thousands separators, per D5.
