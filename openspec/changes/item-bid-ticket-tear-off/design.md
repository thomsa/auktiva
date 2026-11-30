# Design

## Context

- **Reference.** These prototype files are read-only:
  - `prototypes/bid-sheet/item.html`: the `#bid-ticket` markup, the
    `.bidbar`, and the phone ordering CSS at 960px and 767px.
  - `assets/js/app.js`: the item block (`tornLine`, `stubClip`,
    `ticketClip`, `tearStub`, `regrowStub`, and the IntersectionObserver
    for the bid bar).
  - `assets/vendor/framer-motion-dom.js`: the same `animate()` API as the
    app's `framer-motion` ^12.23.
  - Review hooks: `item.html?demo=tear` and `&freeze=0.3`.
- **The page today** (`src/pages/auctions/[id]/items/[itemId].tsx`, about
  1200 lines on HEAD; `main` has #75's keyed-channel wiring):
  - **Chrome and order.**
    - The chrome is its own: navbar, then a `flex h-[calc(100vh-64px)]` row
      with `ItemsSidebar` (lg and up) and a scrolling `<main>` that hosts
      `SeasonGarland`.
    - Below `xl` the bid card renders after everything else.
    - The bid card is `sticky top-4` only at `xl`.
  - **Bid flow.**
    - `handleBid` validates on the client (`minBid` computed inline as
      `currentBid + minBidIncrement` or `startingBid`).
    - It POSTs `/api/auctions/{id}/items/{itemId}/bids` with `amount` or
      `enteredRepresentation`, `currencyProfileId`, and `isAnonymous`
      (PER_BID only).
    - On 201 it `await mutate()`s and clears the inputs. There is no success
      feedback.
  - **Errors.** Inline `setError`. Rule violations are joined with `" • "`.
  - **Realtime.** `useEvent(itemChannel, BID_NEW, handleNewBid)` with
    `applyBidNewEvent`, which dedupes by bid id.
  - **Hardcoded English and locale formatting.**
    - Strings: "No end date", "Winner Contact", "You cannot bid on this
      item.", "Currency", "Min Increment", "Total Bids", the `":"`
      suffixes, the `" • "` separator, the `n / total` gallery counter and
      the image alt template.
    - Formats: `toLocaleDateString("en-US")`, `toLocaleString()` for bid
      times, and `symbol + toFixed(2)` for amounts.
    - `DiscussionSection.tsx` has English `Error` fallbacks.
  - **Highest marker.** `badge badge-primary badge-xs`, which turns cranberry
    in season.
  - **Unused components.** `BidForm.tsx`, `BidHistory.tsx`, `ItemSidebar.tsx`
    and `ItemGallery.tsx` have no importers outside the barrel `index.ts`.
- **From change 2.**
  - `Ticket` (with `tearFromBottom="measure"`), `Ticket.Tear` and
    `TicketShadow`.
  - `LotMarker`, `LadderRow`, `LadderHeader` and `useLadderWrite`.
  - `LiveBidsIndicator`, `getItemLotNumber` and `paper.css`.
- **Strings that already exist.**
  - `item.bid.title`, `placeBid`, `placingBid`, `yourBid`, `minBid`,
    `bidAsAnonymous`, `anonymousTooltip`, `bidPlaced`, `cannotBid`,
    `currency`, `minIncrement`, `highestBidder` and `biddingEnded`.
  - `item.history.title`, `highest`, `anonymous` and `you`.
  - `status.live`, `time.endsAt` and `auction.overview.status.open`.

## Goals / Non-Goals

**Goals:**

- On every screen size, a bidder reaches the amount field quickly.
- An accepted bid is confirmed unmistakably, with and without motion.
- The item page reads correctly in all five locales.

**Non-Goals:**

- Changing bid rules, minimum computation or currency semantics.
- Changing the full history's visibility. Its owner view stays.
- The items sidebar's behaviour, discussions' behaviour, and the end-item
  dialog's flow. These are restyled only.

## Decisions

### D1. One DOM order, two layouts

The page body becomes a CSS grid whose DOM order is the phone reading order:

1. back link, draft banner and title block;
2. gallery;
3. bid ticket (or the owner, ended or cannot-bid panel);
4. description;
5. bid history;
6. discussions.

- **Below `xl`:** a single column in that order. This matches the owner's
  request and keeps the DOM order and the visual order identical for
  keyboard and screen-reader users.
- **At `xl` and wider:** `grid-template-columns: minmax(0,1fr) 384px`. The
  bid panel goes in the right column, spanning every row and `sticky top-4`.
  The rest stacks in the left column through `grid-row`. The tab order is
  still the reading order on phones and stays sensible on desktop: the panel
  comes right after the gallery.
- **Viewport height.** The scroll container's height changes from `100vh` to
  `100dvh` (`h-[calc(100dvh-64px)]`). Phone browser bars then no longer hide
  the last content or the sticky bar.

The item page keeps its own chrome and scroll container (change 1 D9). Only
the content inside `<main>` changes.

### D2. The bid ticket

`ItemBidTicket` renders inside `TicketShadow` as
`Ticket cut="card" tearFromBottom="measure"`, only when the viewer can bid
(`canBid && !isEnded`).

- **Owner, ended, and cannot-bid states** render the same upper part on a
  normal sheet with their existing messages and actions:
  - **owner:** `cannotBidOwn` and End bidding;
  - **ended:** `biddingEnded` and, for the winner or owner, the contact link
    (`item.bid.winnerContact`, new);
  - **fallback:** `cannotBid`.

  Paper means "your ticket to bid".

- **Upper part.**
  - The `sheet-title` "Place a bid" (`item.bid.title`).
  - A row with "Current bid" (`item.bid.currentBid`, new) and the Live stamp
    (`StatusBadge status="active"`).
  - The amount at 34px 900 in pen, formatted with `formatAuctionAmount` and
    the selected profile.
  - The starting bid line.
  - The standing: a green Winning stamp with `item.bid.highestBidder` when
    the viewer leads.
  - **Deadline.** A red-marker countdown plus the localized end time
    (`useFormatters().formatDate`). The anti-snipe note shows when it is
    enabled.
    - On phones only the countdown line shows, above the form.
    - An item without its own end date shows the auction's end, or
      `item.bid.noEndDate` (new) when neither exists.
  - A ledger `dl` with Currency, Minimum step and Total bids (new
    `item.bid.totalBids`). On phones it moves under the stub so the form
    stays near the top.
  - `LiveBidsIndicator` for the item channel.
- **`Ticket.Tear`.**
- **Stub (the form).**
  - **Header:** "Nº {serial}" (`item.bid.serial`), where serial is the next
    bid's number (`bids.length + 1`, padded to three digits), and
    "{lot} · {yourBid}" (`item.bid.lotYourBid`, new, "Lot {number} · Your
    bid").
  - **Amount.** The amount field 56px, 22px 800 pen, with the currency unit
    and the "Min: …" label, or today's denomination inputs and profile
    select.
  - The anonymous checkbox and hint, PER_BID only, with the existing
    strings.
  - The error line, which is `aria-describedby` on the input.
  - Place bid, `btn-primary` at lg size, which is cranberry in season.
- **Minimum.** The inline computation moves unchanged into
  `src/lib/bid-minimum.ts` (`getMinimumNextBid(item)`) and is unit-tested.
  Labels, `min` and the error use it.

### D3. Tear-off sequence

A `useTearOff()` hook owns the sequence. The page calls
`tearOff.run({ amount, isAnonymous })` after the POST returns 201. The bid
flow is otherwise unchanged.

1. **Prepare.**
   - Generate one ragged line:
     `createTornLine(random = Math.random): [x%, y px][]`, from x = 0 to 100
     in steps of 2 to 5.5 with y from 1 to 8. It is pure and tested with a
     seeded random.
   - Clip the ticket with `ticketClipPath(line, cutY, padX)`.
   - Render `TornStub` in a body portal. It is a React copy of the stub (not
     a DOM clone) at the stub's rect, with:
     - the typed amount and the anonymous choice;
     - every control disabled, `inert` and `aria-hidden`;
     - the button reading "Bid placed" (`item.bid.bidPlacedShort`, new);
     - `stubClipPath(line)` and the bottom perforation mask.
   - Hide the live stub (`visibility: hidden`).
2. **Give.** `animate(ticket, { y: [0, 4, 0] }, { duration: 0.42, ease: "easeOut" })`.
3. **Tear and fall.** `animate([[fly, { rotate: [0, 7], y: [0, 6] }, { duration: 0.22, ease: [0.3, 0.7, 0.4, 1] }], [fly, { y: 280, x: -60, rotate: 26, opacity: 0 }, { duration: 0.75, ease: [0.55, 0, 0.9, 0.4] }]])`
   with `transform-origin: 100% 0%`. The stub tips from its right corner.
   Remove the portal afterwards.
4. **Write.**
   - `mutate()` the item SWR. The accepted bid comes back from the server or
     from the realtime event, deduped by bid id.
   - `ItemBidHistory` writes it in with `useLadderWrite`: strike the
     previous current line, then write the new one.
5. **Regrow.**
   - Show the live stub with the next serial and the new minimum.
   - Animate it with `{ opacity: [0, 1], y: [-14, 0] }` (spring, stiffness
     360, damping 28).
   - Animate the ticket's clip from `inset(0 0 {h-cut}px 0)` to `inset(0)`
     over 0.45 s with ease `[0.16, 1, 0.3, 1]`, then clear `clip-path`.

**Feedback and focus.**

- Each accepted bid shows `showToast(t("bidPlaced"))`. The toast is
  `role="status"`. It runs at step 1, so it is announced at the same moment
  with or without motion.
- If focus was in the form at submit, it returns to the amount field after
  step 5, with no scroll.

**Guards.**

- Place bid stays disabled from submit until the regrow ends (about 1.7 s).
- On unmount, every animation control is stopped and the portal removed.
- A failed POST never starts the sequence. The inline error shows as today.

**Reduced motion.** `useReducedMotion()` from `framer-motion`.

- Skip steps 1 to 3 and 5. The bid lands, history updates without the
  strike or write motion, and the toast still shows.

**Review hook.** `?demo=tear` is not ported. QA uses a real bid. A
`?freeze=` hook is not shipped.

### D4. Phone sticky bid bar

`StickyBidBar` shows below 768px when the viewer can bid.

- **Position.** Fixed above `MobileBottomNav`:
  `bottom: calc(64px + env(safe-area-inset-bottom))`. Full width, 12px
  gutter. Sheet background with a hairline top and `shadow-lift-hover`.
  `z-40`, below the toasts and modals.
- **Content.**
  - A label: "Current bid", or "Current bid · you lead"
    (`item.bid.barLabel`, `barLabelLeading`, new).
  - The current amount in pen. It is green when you lead, and the text says
    so.
  - A primary button "Bid {min}+" (`item.bid.barCta`, new). It is a button,
    not a link.
- **Behaviour.**
  - The button scrolls the stub into view (smooth, or instant under reduced
    motion) and then focuses the amount field.
  - An `IntersectionObserver` on the stub (root `null`, threshold 0.4)
    hides the bar while at least 40% of the form is visible. A null root
    accounts for the nested scroll container's clipping.
  - When hidden, the bar is `aria-hidden` and `inert`, and slides 120% down
    (no motion under reduced motion).
- **Spacing.** The page's bottom padding grows by the bar's height on phones,
  so the last discussion stays reachable.

### D5. Bid history

`ItemBidHistory` lists every bid, newest first.

- **Composition.** It is built from change 2's `LadderHeader` and
  `LadderRow` in a `full` layout, with these columns:
  - an avatar initial;
  - the name, or "Anonymous", or "You" (existing keys);
  - the localized time (`useFormatters().formatDate`);
  - the amount through `formatAuctionBidDisplay`.
- **Lines.**
  - The current line is bold, with a green "Highest" stamp
    (`StatusBadge status="winning" label={t("history.highest")}`), green in
    every season.
  - Older lines are struck.
- **Visibility.** It keeps the existing owner view from
  `getItemDetailPageData` (the item owner sees names). Only the ladders on
  cards and the TV use the member view.
- **Order.** The client sorts by `createdAt` desc, with amount as the
  tie-break, because realtime merges prepend while the SSR order is by
  amount.

### D6. Localisation

- **Moved to keys.** Every string listed in Context moves to `item.json`.
- **New keys:**
  - `item.bid.currentBid`, `serial`, `lotYourBid`, `bidPlacedShort`;
  - `item.bid.barLabel`, `barLabelLeading`, `barCta`;
  - `item.bid.noEndDate`, `totalBids`, `winnerContact`, `minimumStep`;
  - `item.gallery.counter` ("{current} of {total}"), `item.gallery.imageAlt`;
  - `item.bid.ruleSeparator`;
  - `item.discussion.errors.*` for the `DiscussionSection` fallbacks.
- **Existing keys are reused** wherever they exist. For example "Bid as
  anonymous" stays `item.bid.bidAsAnonymous`, so no existing copy changes.
- **Formatting.**
  - Dates use `useFormatters()`.
  - Amounts use `formatAuctionAmount` and `formatAuctionBidDisplay` with the
    item's profile.
  - Counts use ICU plurals.
- A grep check in task 6.1 confirms that `"en-US"`, `toLocaleString(` and
  `toFixed(` no longer appear in the item page or its new components.

### D7. Removals and extraction

- **Deleted:** `BidForm.tsx`, `BidHistory.tsx` and `ItemSidebar.tsx`, and
  their `export *` lines in `src/components/item/index.ts`.
- **Gallery.** The inline gallery (main image, prev and next, counter,
  thumbnails, empty state) moves into `ItemGallery.tsx`, replacing its
  unused content. It is restyled with a 6px radius and hover-revealed
  controls that also show on focus.

### D8. Lot number on the item page

`getItemDetailPageData` adds `lotNumber` from change 2's
`getItemLotNumber(itemId)`. A draft gets `null`, and its stub header shows
only "Your bid". The title block shows `LotMarker size="lg"` beside the name,
which becomes a kraft tag in season.

## Risks / Trade-offs

- **The animation overlaps realtime.** The bid's own `bid:new` may arrive
  before step 4. → `applyBidNewEvent` dedupes by id. `useLadderWrite` keys
  by bid id, so the write runs once.
- **Clip-path and mask cost on low-end phones.** → One element for under
  2 s. Motion reviewers check frame times in a 4x CPU-throttled trace (task
  5.3).
- **Sticky bar over content.** → Extra bottom padding, the bar is inert
  while hidden, and QA taps the last discussion control at 375px.
- **Conflict with the currency change's open task 4.4.** → It is called out
  in the proposal. Both use the same existing helpers.
- **Large page file.** → D1, D2, D5 and D7 move most markup into components.
  The page keeps data, realtime and the submit flow.

## Migration Plan

- There are no data changes.
- Rollback is a revert.
- Removed components had no importers.

## Decisions confirmed by the owner (2026-11-29)

- **Non-bidding states use a normal sheet** (D2). Only the bidding state is
  paper.
- **Existing anonymous-bid wording is kept** ("Bid as anonymous"), not the
  prototype's "Bid anonymously".
- **Item-page badges.** The pen Live stamp stays for the item's bidding
  state, as the design system defines it. The page adds change 2's green
  "Live bids" connection indicator. Highest becomes a green stamp that never
  turns cranberry.

The overlap with `auction-custom-currencies-and-rules` (Risks) is still
undecided by the owner and stays a noted risk.

## Deviations recorded during implementation (2026-11-30)

The coordinator accepted these on review of the dev checks.

- **Sticky panel** (D1). The bid panel is `sticky top-4` only at `xl` and a
  viewport at least 50rem tall, so Place bid is never cut off on short
  laptop screens.
- **Bid bar offset** (D4). The bar sits at
  `bottom: calc(4rem + 1px + env(safe-area-inset-bottom))` instead of 64px,
  so it tracks the tab bar's real height when text is enlarged.
- **Torn copy** (D3). In `TornStub` the inputs are `readOnly` and the button
  is not `disabled`. The whole copy is `inert` and `aria-hidden`, so it keeps
  the paper look instead of disabled grey.
- **Validation** (D2). The stub form is `noValidate`. A too-low or invalid
  amount shows the localised inline error (`aria-invalid`,
  `aria-describedby`) instead of the browser's own bubble.
- **History styles** (D5, D7). The history and gallery styles live in
  `src/styles/item-history.css`, which `item-ticket.css` imports, so
  `globals.css` still gains a single import line.
- **History time column** (D5). `LadderHeader` has two columns, so the time
  sits inside the bidder cell, after the name, and there is no separate
  "When" header.
- **Deadline clock.** `BidDeadline` keeps a small copy of the private
  `useNow` clock from `AuctionOverviewHeader`, to avoid editing a file that
  changes 4 and 5 may touch. Exporting a shared hook is a follow-up.
- **Held snapshot during the tear** (D3, from the motion review). From
  submit until the torn piece has fallen, the page renders the ticket head
  and the history from a snapshot of the item, so the bid's own early
  `bid:new` cannot reflow the ticket under the piece. The regrow opens the
  same ragged clip downward instead of an `inset()` clip.
- **Per-item submit guard.** Responses that arrive after the viewer switches
  items are ignored, and cancelled animations settle, so Place bid never
  stays locked after a mid-tear switch.
- **Rule messages.** Rejected bids map the API's top-level `violations` to
  new `item.bid.rules.*` messages, joined with `item.bid.ruleSeparator`,
  with `errors.bid.placeFailed` as the fallback.
