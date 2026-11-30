# Tasks

Dependencies and parallelism:

- **Group 0** prepares the base: change 2 is published, and this change gets
  its own worktree.
- **Group 1** (pure helpers and strings) fixes the contracts. Groups 2
  (ticket and tear-off) and 3 (history, gallery, localisation) then touch
  disjoint files and can run in parallel.
- **Group 4** (page layout and phone bar) depends on groups 2 and 3, because
  it owns the page file they plug into.
- **Group 5** is integration, motion review and browser QA.
- **Parallel with changes 4 and 5.** This change runs alongside them in
  separate worktrees. It owns the item page, `src/components/item/*`
  (except `ItemCard.tsx` and `ItemListItem.tsx`, which change 2 owns),
  `src/styles/item-ticket.css` and `messages/*/item.json`.
  - It shares only the root `DESIGN.md`, with its own section, and the
    stylesheet import list in `globals.css`. Both are one-hunk merges.

Prerequisites:

- Change 2 (`auction-lot-tickets-live-bids`) is published.
- Node from `.nvmrc`, `npm ci`, `npm run db:generate`, and a local SQLite
  database seeded with `npm run seed:test-db`.
- A realtime server on its own port for live checks.
- The prototype on port 4321 for reference. Do not edit `prototypes/`,
  `.impeccable/`, `.taste-skill/` or `.claude/`.

UI note: groups 2 to 4 change components, styles, layout and interaction
code. Per AGENTS.md, each developer loads `design-taste-frontend` before
editing UI code and names the guidance applied. Motion follows the
prototype's timings in design.md D3. Use change 2's paper primitives without
editing them, and raise any gap instead.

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

- [x] 0.1 Create the worktree from the published change 2 commit, and record its path, branch and base. Verify with `git rev-parse --show-toplevel`, and that `src/components/paper/index.ts` exports `Ticket`, `TicketShadow`, `LotMarker`, `LadderRow` and `useLadderWrite`, and `item.service.ts` exports `getItemLotNumber`.

## 1. Contracts: helpers and strings

Owner files:

- `src/lib/bid-minimum.ts` and its test (new)
- `src/components/item/bid-ticket/tear-geometry.ts` and its test (new)
- `messages/{en,de,es,hu,pl}/item.json`

- [x] 1.1 Move the minimum computation into `getMinimumNextBid(item)` (design.md D2) unchanged, and test the no-bid, with-bid and integer-only cases. Add `createTornLine(random)`, `stubClipPath(line)`, `ticketClipPath(line, cutY, padX)` and `formatBidSerial(count)` per D3, tested with a seeded random: the first point is at x 0, the last at 100, every y is between 1 and 8, both clip paths share the same points, and `formatBidSerial(12)` is "013". Verify with `npx tsx --test src/lib/bid-minimum.test.ts src/components/item/bid-ticket/tear-geometry.test.ts`.
- [x] 1.2 Add every new D6 key to `item.json` in all five locales, with ICU plurals where counts appear. Verify with `npx tsx --test src/i18n/messages-parity.test.ts`.

## 2. Bid ticket and tear-off

Owner files:

- `src/components/item/bid-ticket/ItemBidTicket.tsx`, `TornStub.tsx`, `useTearOff.ts` and `index.ts` (new)
- `src/styles/item-ticket.css` (new) and its import line in `globals.css`

Starts after group 1.

- [x] 2.1 Build `ItemBidTicket` per D2. It has the upper part (current bid, Live stamp, standing, deadline, details), `Ticket.Tear`, and the stub form with serial, lot label, amount or denominations, anonymous option (PER_BID only), error line and Place bid. Use `Ticket tearFromBottom="measure"`. Verify in the browser in light and dark, in and out of season, that the notches follow the tear when the anonymous hint or an error appears, and that the owner, ended and cannot-bid states render on a normal sheet (item-bidding: "Bidder opens an item", "Owner opens their item", "Anonymous option").
- [x] 2.2 Implement `useTearOff` and `TornStub` per D3, with the portal copy, give, tear, fall, write hand-off and regrow steps, the disabled-submit guard, cleanup on unmount, focus return, and reduced-motion skipping. Verify with a real accepted bid in the browser, and with a 0.3 s capture from a Performance recording. The two torn edges must match, the fallen piece must show the typed amount and "Bid placed", the fresh stub must show the next serial and minimum, a rejected bid must not tear, a second press must send nothing, and emulated reduced motion must show no motion and still show the toast (item-bidding: "Accepted bid", "Rejected bid", "No double submit", "Reduced motion", "Confirmation is announced").

## 3. History, gallery and localisation

Owner files:

- `src/components/item/ItemBidHistory.tsx` (new)
- `src/components/item/ItemGallery.tsx`
- `src/components/item/index.ts`
- `src/components/item/DiscussionSection.tsx` (the error fallbacks only)
- Deletion of `BidForm.tsx`, `BidHistory.tsx` and `ItemSidebar.tsx`

Starts after group 1.

- [x] 3.1 Build `ItemBidHistory` per D5 from `LadderHeader` and `LadderRow`: newest first, struck older lines, and the green Highest stamp written in with `useLadderWrite`. Verify with the season forced on that Highest is green, and that a live bid from a second browser writes in once (item-bidding: "Highest in season", "Live bid on the item page").
- [x] 3.2 Move the inline gallery into `ItemGallery.tsx` per D7, with a localized counter and alt text and controls visible on focus. Delete `BidForm.tsx`, `BidHistory.tsx` and `ItemSidebar.tsx` and their barrel exports. Localize the `DiscussionSection` fallbacks. Verify with `npx tsc --noEmit`, with `grep -rn "BidForm\|BidHistory\|ItemSidebar\b" src` returning nothing, and by keyboard-stepping the gallery.

## 4. Page layout and phone bar

Owner files:

- `src/pages/auctions/[id]/items/[itemId].tsx`
- `src/components/item/bid-ticket/StickyBidBar.tsx` (new)
- `src/lib/services/item.service.ts` (`getItemDetailPageData` gains `lotNumber` only)

Starts after groups 2 and 3.

- [x] 4.1 Restructure the page body into the D1 grid (DOM order equals phone order, `xl` two columns with a sticky panel, `100dvh`). Wire `ItemBidTicket`, `ItemBidHistory` and `ItemGallery`, add `lotNumber` to the SSR data per D8 with `LotMarker` beside the title, and replace every hardcoded string and en-US or `toFixed` format listed in design.md Context. Verify at 375px, 768px, 1280px and 1600px that the order matches D1, that tabbing follows it, and with `grep -n '"en-US"\|toLocaleString(\|toFixed(' 'src/pages/auctions/[id]/items/[itemId].tsx' src/components/item/bid-ticket src/components/item/ItemBidHistory.tsx src/components/item/ItemGallery.tsx` returning nothing (item-bidding: "Phone order", "Hungarian item page", "Item without its own end date").
- [x] 4.2 Add `StickyBidBar` per D4, with the IntersectionObserver, scroll and focus, inert while hidden, and the extra page padding. Verify at 375px in a device emulator with a bottom safe-area inset (item-bidding: "Bid bar while scrolled away", "Bar hides with the form in view", "Last content stays reachable").

## 5. Integration and verification

Runs on the combined result, with its own port, SQLite database and
realtime server.

- [x] 5.1 Final gate on the integrated commit. `qa` runs `npm run lint`, `npx tsc --noEmit`, `npm test` and `npx prettier --check` on the changed files. In parallel on the same SHA, `browser-qa` runs task 5.2 in one session against `npm run build` and `next start`. Report the SHA, each command with its result, and any baseline failures on change 2's commit.
- [x] 5.2 Browser QA with an owner and two bidders, in VISIBLE and PER_BID auctions, with scalar and denomination currencies. Cover light, dark and system themes; the season on and off; 375px, 768px, 1280px and 1600px; reduced motion; keyboard-only bidding (Tab to the amount, type, Enter); realtime on and disabled; and the `en`, `de`, `hu` and `pl` locales. Check every item-bidding scenario, with screenshots per state.
- [x] 5.3 Motion review of the tear-off. Record it at normal speed and with 4x CPU throttling, and hand it to `impeccable-motion-reviewer` or an equivalent reviewer. Verify that the sequence matches design.md D3 timings, that no frame exceeds 50 ms unthrottled, and that interrupting it by navigating away leaves no orphaned element.
- [x] 5.4 Append the Item page and Bid ticket sections to the root `DESIGN.md`. Verify that the documented values match the shipped CSS and that `npx prettier --check DESIGN.md` passes.

## Workflow follow-up

- Hand the verified commit to `publisher` after the final gate passes on the same SHA.
- If `auction-custom-currencies-and-rules` resumes, update its task 4.4 for the item page work done here.

## Gate record (2026-11-30)

- Worktree `.claude/worktrees/item-bid-tear-off`, branch
  `claude/item-bid-tear-off`, base `0366f56` (change 2). Gated code SHA
  `e8b0bd7`; this record is the only later change.
- First gate on `4dfaa81`: qa (lint, tsc, `npm test` 621/621, prettier,
  build) and browser-qa (`next start` on 3135, Sockudo 6021) passed with no
  blocking findings. The motion review asked for two fixes (hold the ticket
  head and history until the fall ends; regrow from the ragged edge).
- Fix loop 1 (`9a04d0e`, `21edbcd`) and fix loop 2 (`e8b0bd7`) closed every
  should-fix. Final rerun on `e8b0bd7`: lint 0 errors, tsc 0,
  `npm test` 626/626, prettier and build pass; browser journeys for the
  touched areas pass (item switch at 23 offsets, slow POST, nested replies,
  tear with realtime on, reduced motion, rejected bid, keyboard). Unthrottled
  tear frames: max 18.1 ms, p95 18 ms.
- Open nits: hovering the deepest "(edited)" marker at 375px with 200% text
  widens `<main>` while the tooltip shows; at 320px with 200% text replies and
  the "Item Owner" badge overflow; the rich-text editor's "characters" counter
  is English in every locale (shared component, outside this change).
