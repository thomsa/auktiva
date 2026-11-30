# Tasks

Dependencies and parallelism:

- **Group 0** prepares the base. Nothing else starts until it is done.
- **Task 1.1** fixes the shared contracts (`LadderBid`, the per-item details
  fields and `assignLotNumbers`) in `src/lib/ladder-bid.ts` and
  `src/lib/lot-number.ts`. After 1.1, groups 1 (server), 2 (paper
  primitives) and 3 (client merge) touch disjoint files and can run in
  parallel in separate worktrees.
- **Group 4** (lot cards and the auction page) depends on groups 1 to 3.
- **Group 5** owns every `messages/*/*.json` edit and the parity test. Other
  groups ask it for keys. Task 5.1 (the parity test) can land first.
- **Group 6** (docs) runs after group 4. The root `DESIGN.md` has one writer.
- **Group 7** is integration and browser QA on the combined result.

Prerequisites:

- `origin/main` at or after da31c51: #75 (keyed channels), #76 (shared
  bidder rule) and #77 (ITEM_CHOICE migration) are merged. This is met.
- Change 1 (`bid-sheet-design-foundation`) is merged with that `main`.
- Node from `.nvmrc`, `npm ci`, `npm run db:generate`, and a local SQLite
  database seeded with `npm run seed:test-db`.
- A realtime server for browser QA: the Sockudo bundle in `deploy/realtime`,
  or Soketi on its own port.
- The prototype on its own port (`node prototypes/bid-sheet/serve.mjs`,
  4321). Do not edit `prototypes/`, `.impeccable/`, `.taste-skill/` or
  `.claude/`.

UI note: groups 2 and 4 change components, styles and layout. Per
AGENTS.md, each developer loads `design-taste-frontend` before editing UI
code and names the guidance applied in the handoff. Keep the Pages Router
patterns, accessible controls, responsive layouts and next-intl strings.

Verification follows the two tiers in `AGENTS.md` on `main`:

- **Checkpoint, after each task:** only that task's unit tests
  (`npx tsx --test <files>`) and `npx eslint <changed-files>`, plus
  `npx tsc --noEmit` when exported types or signatures change. The browser
  and visual checks named in a task are its acceptance criteria for the final
  gate's single `browser-qa` session, not checkpoint runs.
- **Final gate (group 7), once on the integrated commit:** `qa` runs
  `npm run lint`, `npx tsc --noEmit` and `npm test`, while `browser-qa` runs
  every journey in one session against `npm run build` and `next start`, in
  parallel on the same SHA.
- **Setup:** run `npm ci` only when `node_modules` is missing or
  `package-lock.json` changed, and `npm run db:generate` once per worktree.
- **Code:** source code gets no inline comments or JSDoc.

## 0. Base

- [x] 0.1 Create the implementation worktree from `main` once change 1 has landed. If change 1 is still unpublished, use change 1's branch with `origin/main` merged in, resolving `src/pages/auctions/[id]/index.tsx` and re-running change 1's checks. Record the absolute path, branch and base commit. Verify with `git rev-parse --show-toplevel`, `git log --oneline -3`, and that `src/lib/bidder-visibility.ts` exports `isBidderIdentityHidden(input: BidderIdentityInput)` and `src/lib/services/realtime-channel.service.ts` exports `publishToItem` and `publishToAuction`.

## 1. Server: broadcast, details and lot numbers

Owner files:

- `src/lib/ladder-bid.ts` (new)
- `src/lib/lot-number.ts` and `src/lib/lot-number.test.ts` (new)
- `src/lib/bidder-visibility.ts` and its test
- `src/lib/services/realtime-channel.service.ts`
- `src/lib/services/bid.service.ts` (the publish call only)
- `src/lib/services/item.service.ts` (`getAuctionItemsForListPage` and the new `getItemLotNumber`)
- `src/pages/api/auctions/[id]/details.ts` (types only)
- `src/lib/services/auction-bid-broadcast.test.ts` (new)

- [x] 1.1 Add `src/lib/ladder-bid.ts` with the `LadderBid` type and the per-item details additions (`lotNumber`, `lastBidAt`, `lastBids`) from design.md D5. Add `src/lib/lot-number.ts` with `assignLotNumbers` and `formatLotNumber` (D6), and unit tests for publication order, the `createdAt` fallback when `announcedAt` is null, the `id` tie-break, drafts getting `null`, and padding ("07", "100"). Verify with `npx tsx --test src/lib/lot-number.test.ts` and `npx tsc --noEmit`.
- [x] 1.2 Add `toMemberViewBid(bid, context, viewerId)` to `src/lib/bidder-visibility.ts` per D5, built only on `isBidderIdentityHidden`, with no owner exception and with `isMine`. Extend `src/lib/bidder-visibility.test.ts` over the truth table: VISIBLE, ANONYMOUS, PER_BID named and anonymous, ITEM_CHOICE, unknown mode, the item flag, and the viewer's own hidden bid (`isMine: true`, name null). Verify with `npx tsx --test src/lib/bidder-visibility.test.ts` (auction-live-bids: "Anonymous auction", "Per-bid anonymity").
- [x] 1.3 Add `publishBidToItemAndAuction` to `realtime-channel.service.ts` per D2, and use it in `bid.service.ts` in place of `publishToItem` for `bid:new`. Verify in the new `auction-bid-broadcast.test.ts`, using the SQLite and Soketi-stub harness of `src/lib/api/handlers/bidder-visibility.routes.test.ts`: one bid POST produces exactly one recorded trigger with both keyed channel names and identical data. In ANONYMOUS, PER_BID-anonymous and item-flag cases, that data has no `bidderId` or `bidderName`. With realtime disabled, nothing is sent (auction-live-bids: "Another member bids", "Item page still updates", "Anonymous auction").
- [x] 1.4 Extend `getAuctionItemsForListPage` per D5 and D6: a nested `bids` select (take 3, newest first) projected through `toMemberViewBid`, plus `lastBidAt` and `lotNumber`. Add `getItemLotNumber(itemId)` for change 3. Extend `auction-bid-broadcast.test.ts`, or add `auction-details.routes.test.ts`, to call `GET /api/auctions/[id]/details` as the owner, the item creator, a bidder and a non-bidder member. Verify that each gets at most three bids newest first, the same names, `isMine` only on their own bids, identical lot numbers, `null` for the creator's draft, and 403 for a non-member (auction-live-bids: "Details for a member", "Not a member", "Your own anonymous bid"; paper-tickets: "Same number for everyone").

## 2. Paper primitives

Owner files:

- `src/styles/paper.css` (new) and `src/styles/paper.test.ts` (new)
- `src/styles/globals.css` (the import line)
- `src/styles/christmas.css` (paper season rules only)
- `src/components/paper/*` (new: `Ticket.tsx`, `TicketShadow.tsx`, `LotMarker.tsx`, `BidLadder.tsx`, `useLadderWrite.ts`, `PaperDefs.tsx`, `index.ts`)
- `src/pages/_app.tsx` (the `PaperDefs` mount line)

Starts after 1.1.

- [x] 2.1 Create `paper.css` per D7: the `.paper` dark-ink token scope, the texture and paper background, the `.ticket` mask with bottom-anchored notches, `.tear`, the `.ticket-shadow` drop-shadows (light and dark), hover lift, the `.ticket-glow` overlay, and the reduced-motion rules. Add `paper.test.ts`, which fails if a highlight rule or its keyframes declares any `background` property, and if `.ticket` declares a background other than through `.paper`. Verify with `npx tsx --test src/styles/paper.test.ts src/styles/christmas-tokens.test.ts` (paper-tickets: "Highlight over paper").
- [x] 2.2 Build `Ticket` (`cut="card" | "flat"`, `tearFromBottom` or `"measure"`, `glowKey`), `Ticket.Tear` and `TicketShadow`. Verify on a temporary QA page, removed afterwards: in light and dark at 375px and 1280px, and at 200% browser text size, the notches sit on the tear line at first paint with no JS-driven shift. The shadow follows the cuts, and `measure` mode places the notches after a stub height change (paper-tickets: "Notches meet the tear line", "Shadow follows the cuts", "Dark theme").
- [x] 2.3 Build `LotMarker` (ring year-round, the kraft tag in season with three cuts by `index`, translated label, hidden accessible name, sizes per D8), and `PaperDefs` mounted once in `_app.tsx`. Add the ribbon top edge and the paper action override to `christmas.css` per D12. Verify in the browser that the tag box is reserved at first paint with no layout shift (a Performance-panel CLS of 0 for the grid), and that with the season off the document has no tag, defs or ribbon element (seasonal-theming: "No shift when tags arrive", "Out of season"; paper-tickets: "Screen reader").
- [x] 2.4 Build `BidLadder`, `LadderRow`, `LadderHeader` and `useLadderWrite` per D9: three rows with padding rows, strike and write motion keyed by bid id, viewer standing colours, the "You" labels, and amounts through `formatAuctionBidDisplay`. Verify with `npx tsc --noEmit` and in the browser that a simulated new line strikes and writes once, and only shows the result under emulated reduced motion (paper-tickets: "Lot with many bids", "Lot without bids", "Viewer's own bid", "Reduced motion").

## 3. Client merge and refresh policy

Owner files:

- `src/lib/realtime/auction-bid-merge.ts` and its test (new)
- `src/lib/realtime/fallback.ts` and `fallback.test.ts` (adding `resolveAuctionPageRefresh`)

Starts after 1.1.

- [x] 3.1 Implement `applyBidNewEventToAuctionItems` per D4 and test every branch: an unknown item, a duplicate bid id, the viewer's own named bid, another named bidder over the viewer's stake, a hidden bid with and without a stake (`needsRevalidate`), the first bid on a lot, `newEndDate`, and the three-line cap. Verify with `npx tsx --test src/lib/realtime/auction-bid-merge.test.ts`.
- [x] 3.2 Add `resolveAuctionPageRefresh` per D3, with tests: realtime disabled gives 5 s and focus revalidation; enabled but disconnected gives 5 s; connected gives 30 s with no focus revalidation; a hidden tab gives 0. Verify with `npx tsx --test src/lib/realtime/fallback.test.ts`.

## 4. Lot cards and the auction page

Owner files:

- `src/components/item/ItemCard.tsx` and `src/components/item/ItemListItem.tsx`
- `src/components/auction/AuctionOverviewHeader.tsx`
- `src/components/auction/LiveBidsIndicator.tsx` and `src/components/auction/YourBidsTally.tsx` (new)
- `src/pages/auctions/[id]/index.tsx`

Starts after groups 1 to 3.

- [x] 4.1 Rebuild `ItemCard` as a grid ticket and `ItemListItem` as a flat paper row per D10: marker or Draft stamp, the stamp order including Your listing in red marker, photo, ladder, red-marker closing time, and the edit control on hover and focus. Verify at 375px, 768px and 1280px in light and dark, in grid and list views, for a bidder and an owner. Check the stamps, the Your listing stamp and that tabbing reaches each card link and edit button with a pen focus ring (paper-tickets: "Switching to list view", "Dark theme").
- [x] 4.2 Wire the auction page per D3: SSR `channelKey`, `useAuctionChannelKey`, the auction channel, `bid:new` through `applyBidNewEventToAuctionItems` with `mutate(..., { revalidate: false })`, `item:created` and the reconnect and channel-change refreshes, `bid:outbid` on the user channel, the coalesced revalidation, and `resolveAuctionPageRefresh`. Pass `glowKey` so the glow restarts per bid. Verify with two browsers on one auction, realtime on (auction-live-bids: "Another member bids", "Outbid while watching", "New lot published"), and with `NEXT_PUBLIC_REALTIME_DRIVER` unset (auction-live-bids: "Realtime disabled").
- [x] 4.3 Add the owner and admin tally to `AuctionOverviewHeader`, plus `LiveBidsIndicator` and `YourBidsTally` in the items toolbar, per D11. Verify that the indicator states follow a stopped and restarted realtime server, and that the tally, "Your bids" line and stamps change on a live bid. Verify that a bidder sees no tally and a member with no bids sees no "Your bids" line (auction-live-bids: "Organizer tally", "No bids yet", "Connected", "Connection lost", "Item edited while live").

## 5. Strings

Owner files: `messages/{en,de,es,hu,pl}/common.json`,
`messages/{en,de,es,hu,pl}/auction.json`, and `src/i18n/messages-parity.test.ts`
(new).

- [x] 5.1 Add `messages-parity.test.ts` per D13: key parity across the five locales for all 14 files, and no message value containing "bid sheet". Verify with `npx tsx --test src/i18n/messages-parity.test.ts`. It must pass on the base before any new key, or the existing gaps are listed and fixed in this task.
- [x] 5.2 Add the D13 keys in all five locales, with natural translations and ICU plurals for counts, and the translated tag label. Verify with the parity test, and in the browser in `de`, `hu` and `pl` that the tally, "Your bids" line, indicator and ladder labels fit at 375px without overflow (seasonal-theming: "Tag label in another locale").

## 6. Docs

Owner files: root `DESIGN.md`, `docs/content/developers/realtime.mdx`,
`deploy/realtime/README.md`.

- [x] 6.1 Append Paper ticket, Lot marker, Bid ladder and Live lots sections to `DESIGN.md`, replacing its "arriving in later changes" note for these parts. Verify that the documented values match `paper.css` and the components, and that `npx prettier --check DESIGN.md` passes.
- [x] 6.2 Document in `realtime.mdx` and the Sockudo README that `bid:new` is sent to the item and auction channels in one request, and that delivered messages scale with open auction pages. Verify with `npx prettier --check` on both files.

## 7. Integration and verification

Runs on the combined result, in the change's worktree, with its own port,
SQLite database and realtime server.

- [x] 7.1 Final gate on the integrated commit. `qa` runs `npm run lint`, `npx tsc --noEmit`, `npm test` (including every new test file) and `npx prettier --check` on the changed files. In parallel on the same SHA, `browser-qa` runs tasks 7.2 to 7.4 in one session against `npm run build` and `next start`. Report the SHA, each command with its result, and any baseline failures on the base commit.
- [x] 7.2 Browser QA with seeded data and three accounts (owner, a bidder who is winning one lot and outbid on another, and a second bidder), on auctions with VISIBLE, ANONYMOUS and PER_BID visibility. Cover:
  - light, dark and system themes, with the season forced on and off in both (`localStorage["auktiva-season"]`);
  - 375px, 768px, 1280px and 1600px;
  - grid and list views;
  - reduced motion;
  - keyboard-only navigation of the toolbar, the cards and the view toggle;
  - realtime on, stopped mid-session and disabled;
  - the `en`, `de`, `hu` and `pl` locales.

  Collect screenshots per state and check every paper-tickets, auction-live-bids and seasonal-theming scenario in this change.

- [x] 7.3 Seed an auction with 60 items and 40 bids each. Time `GET /api/auctions/[id]/details` locally, and record a Performance trace of 20 live bids on the grid. Verify that the details call stays under 300 ms (otherwise apply the D5 fallback query) and that no frame takes longer than 50 ms while a bid writes.
- [x] 7.4 Measure contrast on the paper for body text, `ink-3` labels, the current bid in pen, green and amber, every stamp, and a primary button in and out of season. Verify that every pair meets the paper-tickets "Readable on paper" threshold, and report the ratios.

## Workflow follow-up

- Hand the verified commit to `publisher` after the final gate passes on the same SHA.
- After release, start changes 3, 4 and 5 in separate worktrees branched from the published result (see the change 2 report for file ownership).

## Gate record

- Worktree `.claude/worktrees/lot-tickets-live-bids`, branch
  `claude/lot-tickets-live-bids`, base 46cc2fe (change 1 merged with
  `origin/main` da31c51).
- First gate on 7d36d71: `qa` passed (lint 0 errors, `tsc` clean,
  `npm test` 604/604, prettier clean, build OK). `browser-qa` failed the list
  view at 375px (blocking) and the tally total, which counted drafts.
- Fixes in 4270d7e and c9ee173. Gate rerun on c9ee173: `npm run lint` 0
  errors (6 existing `no-img-element` warnings), `npx tsc --noEmit` clean,
  `npm test` 605/605, prettier clean, and `npm run build` passed in the
  browser pass. The failed and touched journeys pass; the other journeys
  carry forward from 7d36d71.
- 7.3: details on 60 lots × 40 bids took a median of 25 ms (max 36 ms). Over
  20 live bids the longest frame was 18.2 ms.
- 7.4: every pair on `#f9f6ef` is 4.92:1 or better. Body text is 14.8:1,
  `ink-3` 5.04:1, the pen bid 8.30:1, green 6.12:1 and amber 5.44:1. The
  primary button is 8.33:1, and 7.42:1 in season.
- Still open, from before this change: on phones the fixed bottom nav can
  cover a focused row, and `<html lang>` stays `en` in every locale.
