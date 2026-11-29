# Proposal

## Why

The owner approved a "Silent-Auction Bid Sheet" redesign, prototyped in
`prototypes/bid-sheet/`. Every later piece of it (paper tickets, live lot
cards, the tear-off bid ticket, the TV view, the landing page) depends on one
shared foundation: the palette, the typeface, the stamps, the chrome and the
seasonal layer. Today the app runs stock daisyUI `light`/`dark` themes with an
indigo/pink gradient brand, and its Christmas layer (trees, Santa, gradient
washes) is built for that look. The Christmas season is live now
(20 November to 6 January), so the new seasonal layer has to arrive with the
foundation rather than after the whole redesign.

The redesign ships as a sequence of independently releasable changes. This
is the first. See design.md, "Delivery roadmap", for the follow-up changes.

## What Changes

- Replace the stock daisyUI themes with the bid-sheet palette for light and
  dark, under the existing `data-theme` attribute and `auktiva-theme`
  preference, so every page picks up the new look through tokens.
- Add the extra bid-sheet tokens daisyUI has no slot for (pen, pen wash,
  red marker, ruled line, hairline, ink steps, stamp washes) as Tailwind
  utilities, keeping bid ink (`pen`) separate from the action colour
  (`primary`).
- Self-host Libre Franklin through `next/font` (Latin and Latin Extended, so
  German, Hungarian and Polish glyphs render in the face), with tabular
  lining figures on amounts.
- Restyle the shared primitives that carry meaning: status badges become
  stamps (Ended moves from red to navy), prices use pen ink and tabular
  figures, buttons, alerts, toasts and empty states follow the new
  vocabulary.
- Rebuild the global chrome: the top bar with the marker-ring brand mark, the
  phone bottom tab bar, the flat desk page canvas (the blurred background
  blobs go), and a shared header sheet for page headers.
- **BREAKING (visual only):** replace the Christmas layer. The trees, Santa,
  snowflake icon and gradient header washes are removed. The new layer adds
  the fairy-light garland, holly on header sheets, a sprig on the brand mark,
  the cranberry action colour, the pine desk tint, the wrapped-gift scene in
  the auction sidebar (desktop only) and paper snow on the landing hero. No
  seasonal greeting is shown.
- Move the Christmas window into a tested helper, and add a local override so
  QA can force the season on or off outside the window.
- Rewrite the root `DESIGN.md` to describe the shipped foundation.

Not in this change: paper tickets, bid ladders, live auction-page bids, the
item page bid ticket, the TV view, the landing and dashboard redesigns, and
the kraft gift-tag lot numbers and ribbon ticket edges (they decorate
components that arrive in later changes).

## Capabilities

### New Capabilities

- `visual-design-system`: the colour, type, stamp and motion rules every
  Auktiva surface follows, in light and dark themes.
- `app-chrome`: the top bar, phone tab bar, page canvas and page header
  sheet shared by signed-in pages.
- `seasonal-theming`: when the Christmas layer is active, what it may
  decorate or recolour, and what it must never change.

### Modified Capabilities

None. No main specs exist under `openspec/specs/` yet.

## Impact

- **Styles:** `src/styles/globals.css`, a new `src/styles/theme.css`, and a
  rewritten `src/styles/christmas.css`.
- **App shell:** `src/pages/_app.tsx` (font), `src/pages/_document.tsx`
  (season script from the new helper).
- **Components:** `src/components/layout/navbar.tsx`,
  `src/components/layout/mobile-bottom-nav.tsx`,
  `src/components/common/PageLayout.tsx`, `StatusBadge.tsx`,
  `PriceDisplay.tsx`, `AlertMessage.tsx`, `EmptyState.tsx`,
  `src/components/ui/button.tsx`, `toast.tsx`, a new `HeaderSheet` and new
  seasonal components replacing `src/components/seasonal/ChristmasDecor.tsx`.
- **Pages (wrapper and decoration swaps only):** `dashboard.tsx`,
  `history.tsx`, `listings.tsx`, `auctions/admin.tsx`,
  `auctions/[id]/index.tsx`, `auctions/[id]/items/[itemId].tsx`,
  `a/[id].tsx`, `components/landing/Hero.tsx`, and the pages that render the
  blurred background blobs.
- **Docs:** root `DESIGN.md`.
- **No** API, realtime, Prisma schema or migration changes. No new runtime
  dependencies (`next/font` ships with Next.js). No new user-facing strings
  are expected; any that appear ship in all five locales.
