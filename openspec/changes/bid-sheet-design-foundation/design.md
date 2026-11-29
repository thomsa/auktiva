# Design

## Context

- **Reference.** The approved direction is the static prototype in
  `prototypes/bid-sheet/` (`README.md`, `DESIGN.md`, `design.json`,
  `assets/css/auktiva.css`, `assets/css/christmas.css`,
  `assets/js/christmas.js`, `assets/js/boot.js`). Run it with
  `node prototypes/bid-sheet/serve.mjs` (http://127.0.0.1:4321/). The
  prototype is read-only reference material for this change; do not edit it.
- **Styling stack.** `src/styles/globals.css` imports Tailwind 4, the stock
  daisyUI 5 plugin and Iconify Tabler icons. No custom theme exists. The app
  uses daisyUI semantics everywhere: `bg-base-100/200/300`,
  `text-base-content/NN`, `btn-primary`, `badge-*` (~180 uses), `alert-*`
  (~90), `text-secondary` and `from-primary to-secondary` gradients (~150),
  `text-accent` (~30).
- **Theme switching.** `src/pages/_document.tsx` runs an inline script in
  `<body>` before `<Main />` that sets `html[data-theme]` to `light` or
  `dark` from `localStorage["auktiva-theme"]` (`light`, `dark`, `system`),
  and `html[data-season="christmas"]` from 20 Nov to 6 Jan.
  `src/components/providers/theme-provider.tsx` keeps the attribute in sync
  and the navbar toggles it.
- **Chrome.** `src/components/common/PageLayout.tsx` wraps most signed-in
  pages: navbar, two blurred `bg-primary/5` / `bg-secondary/5` blobs, a
  `container` main with `pb-24` for the tab bar, and `MobileBottomNav`. The
  item page (`src/pages/auctions/[id]/items/[itemId].tsx`) composes its own
  chrome: navbar, blobs, and a `h-[calc(100vh-64px)]` row whose `<main>` is
  its own scroll container. `src/components/layout/navbar.tsx` renders a
  gradient wordmark and a `ChristmasFlake`.
- **Christmas today.** `src/styles/christmas.css` (513 lines) and
  `src/components/seasonal/ChristmasDecor.tsx` (`ChristmasScene` trees and
  Santa, `ChristmasFlake`), hooked through `christmas-*` class names on the
  dashboard, auction, item, history, listings, admin and public auction
  (`a/[id].tsx`) pages and the landing hero. No seasonal greeting exists in
  the app or the message files; the prototype's DESIGN.md mentions one that
  the owner rejected.
- **Fonts.** None loaded; the app uses the system stack. CSP in
  `next.config.ts` allows `font-src 'self' data:`.
- **Portals.** `toast.tsx`, `sort-dropdown.tsx`, `stats-card.tsx` and
  `rich-text-editor.tsx` render outside the page tree, so tokens and the font
  must apply at the document root, not on a page wrapper.

## Goals / Non-Goals

**Goals:**

- Every existing page renders coherently in the new palette, in both themes,
  through tokens, before any page is individually redesigned.
- Later changes can rely on a fixed token contract (D2, D3) and on shared
  primitives (stamp, price, header sheet, seasonal mount points).
- The new Christmas layer is live for the rest of this season.

**Non-Goals:**

- Redesigning page bodies (lot cards, ladders, item page, landing sections,
  dashboard rows). Pages keep their layouts; only wrappers, chrome and
  decorations change here. The landing `Hero` gets only the seasonal swap
  (paper snow and garland replace the old scene); change 5 redesigns it.
- Sweeping every legacy `rounded-xl`, gradient heading or `badge-secondary`
  use. The token mapping keeps them legible; the page changes in the roadmap
  replace them as they touch each page.
- Paper tickets, the lot marker, kraft gift tags and ribbon edges (change 2).

## Decisions

### D1. Customise daisyUI's `light` and `dark` themes in place

Declare `@plugin "daisyui/theme" { name: "light"; default: true; ... }` and
`{ name: "dark"; prefersdark: true; ... }` in a new `src/styles/theme.css`,
imported by `globals.css`. Same names mean the existing `data-theme`
attribute, inline script, `auktiva-theme` preference and theme provider keep
working with no migration of stored values.

Mapping (light / dark, from `prototypes/bid-sheet/design.json`):

| daisyUI token                       | Bid-sheet role      | Light                 | Dark                  |
| ----------------------------------- | ------------------- | --------------------- | --------------------- |
| `base-100`                          | sheet               | `#ffffff`             | `#162038`             |
| `base-200`                          | desk                | `#f2f5fa`             | `#0d1424`             |
| `base-300`                          | desk-deep           | `#e6ecf5`             | `#0a101d`             |
| `base-content`                      | ink                 | `#14213d`             | `#e9eef9`             |
| `primary` / `-content`              | action / action-ink | `#1f3fbf` / `#ffffff` | `#9db0ff` / `#0d1424` |
| `secondary`, `neutral` / `-content` | ink navy (closed)   | `#14213d` / `#ffffff` | `#e9eef9` / `#0d1424` |
| `accent` / `-content`               | pen hover           | `#19339e` / `#ffffff` | `#b9c7ff` / `#0d1424` |
| `info`                              | pen                 | `#1f3fbf`             | `#9db0ff`             |
| `success`                           | win                 | `#0b7a43`             | `#4fd398`             |
| `warning`                           | outbid              | `#a85106`             | `#f6b25d`             |
| `error`                             | danger              | `#b3192e`             | `#ff7a86`             |

Shape and depth: `--radius-box: 6px`, `--radius-field: 6px`,
`--radius-selector: 4px`, `--border: 1px`, `--depth: 0`, `--noise: 0`.

`secondary` and `accent` deliberately map to inks, not to the red marker, so
the ~180 legacy `secondary`/`accent` uses cannot spread the marker colour
(Red Marker Rule). Legacy `from-primary to-secondary` gradients become blue to
navy, which stays legible until each page is redesigned.

_Alternatives:_ new theme names (`auktiva`, `auktiva-dark`) would need a
stored-preference migration and edits to the script and provider for no
gain; a parallel custom-property system without daisyUI would leave every
untouched page on stock colours.

### D2. Extra tokens as runtime variables with `@theme inline` utilities

Tokens daisyUI has no slot for are plain custom properties declared next to
the themes (`:root, [data-theme="light"]` and `[data-theme="dark"]`):
`--pen`, `--pen-hover`, `--pen-wash`, `--marker`, `--rule`, `--hair`,
`--win-wash`, `--outbid-wash`, `--closed`, `--lift`, `--lift-hover`,
`--ease`. They are exposed to Tailwind with `@theme inline` so utilities
read the variable at the element (`text-pen`, `bg-pen-wash`, `border-rule`,
`border-hair`, `text-marker`, `bg-win-wash`, `shadow-lift`). Ink steps are
derived inline from daisyUI's own variable:
`--color-ink-2: color-mix(in oklab, var(--color-base-content) 78%, transparent)`
(66% for `ink-3`, 12% for `ink-4`).

`inline` matters: a non-inline `@theme` variable resolves once at `:root`,
so a scoped override (the paper ticket in change 2 redeclares ink and pen to
stay dark in dark mode, or the season recolouring actions) would not reach
the utilities. With `inline`, redeclaring `--pen` or `--color-base-content`
on an element re-themes everything inside it. This is the token-scope
contract change 2 builds on.

The prototype's `rgb(from var(--x) r g b / a)` relative-colour syntax is
replaced by `color-mix(in oklab, ...)` or Tailwind opacity modifiers, which
the app's supported browsers already handle in today's CSS.

### D3. Two inks: `pen` for amounts, `primary` for actions

Amounts use `text-pen` (via `PriceDisplay` and the stamp-adjacent helpers);
buttons use daisyUI `btn-primary`. Outside the season `--color-primary`
equals `--pen`. The season overrides only `--color-primary`,
`--color-primary-content`, the action-text tones `--season-action-text` and
`--action-on-white` (outside the season `#1f3fbf` in both themes) and
the desk/rule/sheet tints (D7), never `--pen`.

### D4. Component-level look through daisyUI 5 component variables

Buttons, inputs, badges, alerts and menus keep their daisyUI classes.
`theme.css` (see the implementation note) tunes them through daisyUI 5's
own variables and small overrides: default `.btn` on the sheet with an
`ink-4` border (hover: desk fill, 30% ink border), `btn-ghost` hover in pen
wash, no button shadow or noise, 40px default height, 1px press nudge,
`input` 44px with the pen focus ring, `alert` soft washes instead of solid
fills. No daisyUI component is forked or copied.

_Implementation note:_ daisyUI 5 emits its components inside Tailwind's
`utilities` layer, in the sub-layers `daisyui.l1.l2.l3`, so a
`@layer components` block cannot override them. The tuning therefore sits in
`@layer utilities { @layer daisyui { l1 { l2 { l3 } } } }`, each rule in the
sub-layer daisyUI uses for that selector. Size modifiers and Tailwind
utilities on an element still win. Two small blocks follow it: a final
`@layer utilities` block that lifts the legacy muted text steps
(`text-base-content/40`, `/50` and `/60`, and daisyUI table headers) to the
ink-3 contrast, makes the status washes (`bg-success|warning|error|info` at
`/5` and `/10`) opaque mixes with the sheet, gives `bg-white text-primary`
the `--action-on-white` label colour, keeps every focus outline in pen and
stops it fading in; and an `@layer components` block that adds the alert icon
to field error text.

`src/components/ui/button.tsx`, `AlertMessage.tsx`, `EmptyState.tsx` and
`toast.tsx` get only the class changes these defaults do not cover.

### D5. Stamps and prices

`StatusBadge` becomes a stamp (24px, 4px radius, 1.5px `currentColor`
border, 11px 800 uppercase, 0.08em tracking, optional 13px icon) with its
existing props and status keys, so call sites do not change. Ended moves from
`badge-error` to navy (`--closed`); Lost becomes muted ink with a dashed
border; `active` renders the Live stamp (pen on pen wash with a pulsing dot
that holds still under reduced motion). A `variant` prop adds `draft`,
`mine` (Your listing, red marker) and `role` for later changes, with labels
from existing translation keys where they exist.

`PriceDisplay` renders in `text-pen` with `tabular-nums lining-nums`.

### D6. Libre Franklin through `next/font/google`, applied at the root

In `src/pages/_app.tsx`:
`Libre_Franklin({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-libre-franklin" })`
(variable font, weights 400 to 900), applied at the document root with a
global style (Next.js's documented Pages Router pattern):

```tsx
<style jsx global>{`
  :root {
    --font-libre-franklin: ${font.style.fontFamily};
  }
`}</style>
```

This way portals inherit it. `theme.css` sets
`@theme { --font-sans: var(--font-libre-franklin), ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }`.
`next/font` downloads the files at build time and serves them from
`/_next/static/media`, which the current `font-src 'self'` CSP already allows.
`latin-ext` is required for Hungarian (ő, ű) and Polish (ł, ą, ę, ż).

_Alternative:_ `next/font/local` with committed woff2 files avoids the
build-time fetch from Google. Rejected for now because Docker, Vercel and
`npm ci` builds already need network access; switch to local files if a
self-hoster reports a build without access to fonts.googleapis.com.

### D7. Season resolution: one pure helper, inline before paint

New `src/lib/season.ts` exports `resolveSeason(date, override)` (returns
`"christmas" | null`) and the inline script string built from it. The
window is 20 Nov to 6 Jan inclusive in local time. The override is read from
`localStorage["auktiva-season"]` (`on` or `off`; anything else means auto).
It has no UI; it is a QA and support hook, documented in `DESIGN.md` and the
developer docs.

`_document.tsx` keeps one inline script and keeps the existing theme logic
unchanged. Client components read the attribute through a small
`useSeason()` hook (`useSyncExternalStore` on `document.documentElement`,
server snapshot `null`), so decorations mount only after hydration and never
cause a hydration mismatch. Seasonal colours and the garland top padding are
pure CSS on `html[data-season="christmas"]`, so they apply at first paint.

Season token overrides (from `design.json`), under
`:root[data-season="christmas"]` and
`:root[data-season="christmas"][data-theme="dark"]`, in the unlayered
`christmas.css` (_implementation note:_ the daisyUI themes sit in
`@layer base`, and the built dark selector has specificity 0,4,1, so the
overrides win because they are unlayered, not by specificity):

| Token                                 | Light                 | Dark                  |
| ------------------------------------- | --------------------- | --------------------- |
| `--color-primary` / `-content`        | `#a51d36` / `#ffffff` | `#9c2038` / `#ffffff` |
| `--color-base-200` (desk)             | `#eef4f0`             | `#0a1712`             |
| `--color-base-300` (desk-deep)        | `#e0eae3`             | `#07110d`             |
| `--rule`                              | `#d3e4d9`             | `#24443a`             |
| `--color-base-100` (sheet), `--hair`  | unchanged             | `#12241d`, 9% ink     |
| `--season-action-text` (action text)  | `#a51d36`             | `#f06b82`             |
| `--action-on-white` (action on white) | `#a51d36`             | `#a51d36`             |

`--season-action-text` is the action colour used as text (links, soft and
outline primary buttons, `text-primary`, primary gradient stops on text). In
light it equals the action fill; in dark it is a lighter cranberry, because
`#9c2038` as text on the pine sheet is about 2:1. A
`prefers-color-scheme: dark` copy of the dark season tokens covers the moment
before `data-theme` is set.

A unit test reads `src/styles/christmas.css` and checks seasonal rules
against an allow-list: any season state may declare only `--color-primary`,
`--color-primary-content`, `--color-base-200`, `--color-base-300` and
`--rule`; the dark season (selector or `prefers-color-scheme: dark` block)
may also declare `--color-base-100` and `--hair`. Season-only custom
properties (`--season-*`) and element-local variables are not theme tokens.
It also keeps an explicit check that `--pen`, `--marker`,
`--color-success`, `--color-warning`, `--color-error` and `--closed` are never
declared.

### D8. Seasonal components replace `ChristmasDecor.tsx`

New `src/components/seasonal/`: `useSeason.ts`, `SeasonGarland.tsx`,
`HeaderHolly.tsx`, `BrandSprig.tsx`, `GiftScene.tsx`, `PaperSnow.tsx`, and
`index.ts`. Each renders `null` unless the season is active, is
`aria-hidden`, absolutely positioned and `pointer-events: none`. SVG shapes,
colours and timings port from `prototypes/bid-sheet/assets/js/christmas.js`
and `christmas.css`; the garland keeps its deterministic bulb layout and
re-lays out on width change through a `ResizeObserver`.

Mount points:

- **Garland:** at the top of each page's scroll container, not on `<body>`,
  so it scrolls away with content. `PageLayout` mounts it inside `<main>`;
  the item page mounts it at the top of its own scrolling `<main>`; the
  landing page mounts it under its navbar (72px). Page top padding (64px, or
  54px under 640px) comes from CSS on the same containers.
- **Brand sprig:** inside the navbar brand mark.
- **Holly:** inside the new `HeaderSheet` (D9).
- **Gift scene:** at the end of the auction page's desktop sidebar, in its
  normal flow (an absolutely placed scene hung past the page canvas when the
  sidebar was the taller column). It can extend the sidebar's height but
  shifts no content above it. Hidden under 1024px. The other decorations
  stay absolutely positioned.
- **Paper snow:** inside the landing `Hero`; not rendered under reduced
  motion.

`ChristmasDecor.tsx` and every `ChristmasScene` and `ChristmasFlake` use are
deleted, along with the old trees, Santa, wash and card CSS. `christmas-*`
hook classes with no remaining rule are removed from markup.
`public/pictures/christmas-santa.webp` stays, because `PRODUCT.md` lists it as
a demo asset.

The kraft gift-tag lot numbers and ribbon ticket edges are out of scope here;
they ship with the lot marker and tickets in change 2.

### D9. Chrome components

- **`navbar.tsx`:** white sheet bar, 64px, hairline bottom. Brand: a
  900-weight 21px wordmark beside a gavel inside a hand-drawn red marker ring
  (SVG ported from the prototype; gavel tilts on hover, not under reduced
  motion). Nav links 14px 600 in `ink-2`, pen-wash hover, current link in ink
  with a 3px pen bar and `aria-current="page"`. Bell, theme toggle and user
  menu keep their behaviour and restyle through D4. The gradient wordmark and
  `ChristmasFlake` go.
- **`mobile-bottom-nav.tsx`:** same four tabs and active rules; white bar,
  hairline top, 64px plus `env(safe-area-inset-bottom)`, 22px icons over
  11px 600 labels in `ink-3`, current tab in pen with `aria-current`.
- **`PageLayout.tsx`:** `bg-base-200` desk, blobs removed, a 1280px wrap with
  `clamp(16px, 3vw, 32px)` gutter, 28px top and 64px bottom page padding, and
  bottom padding that clears the tab bar plus the safe area on phones.
- **Item page chrome:** remove the blobs and use the desk background; its
  layout and scroll container stay as they are (change 3 redesigns it).
- **`HeaderSheet`** (new, `src/components/common/HeaderSheet.tsx`): white
  sheet, hairline border, `shadow-lift`, 6px radius, 20 to 28px padding,
  `relative` so holly can sit on its edge. It replaces the
  `christmas-overview-header` and `christmas-dashboard-header` wrappers on
  `dashboard.tsx`, `auctions/[id]/index.tsx`, `history.tsx`, `listings.tsx`
  and `auctions/admin.tsx`. Header content is kept, but the gradient icon
  tiles (`christmas-header-icon`, `from-primary to-secondary`) become a
  pen-wash tile with a pen icon.
- **Blob sweep:** remove the two blurred background blobs from the other
  pages that render them (`a/[id].tsx`, `auctions/[id]/invite.tsx`,
  `forgot-password.tsx`, `invite/[token].tsx`, `login.tsx`,
  `maintenance.tsx`, `register.tsx`, `reset-password.tsx`,
  `verify-email.tsx`). The landing `Hero` keeps its blobs until change 5.

### D10. Reduced motion and focus globally

`theme.css` sets `:focus-visible` to a 2px pen outline with a 2px offset,
`::selection` in pen, `caret-color: var(--pen)`, and a global
`prefers-reduced-motion: reduce` rule that collapses animation and
transition durations (as in the prototype). Components that animate state,
such as the Live dot and garland twinkle, also have explicit steady styles. Controls revealed only on hover (`group-hover:opacity-100`) also appear
while keyboard focus is on them or inside their group, so no focus target is
invisible.

### D11. Root `DESIGN.md` is rewritten in this change

After this change ships the old indigo/pink system no longer exists, so the
root `DESIGN.md` (and its frontmatter tokens) is rewritten from the
prototype's `DESIGN.md` to describe what shipped: palette, themes, type,
elevation, shapes, buttons, stamps, inputs, navigation, header sheet and the
seasonal layer. It names the bid ladder, paper tickets, lot marker and TV view
as "arriving in later changes". It omits the rejected seasonal greeting and
documents the `auktiva-season` override. Each later change updates its own
component sections.

## Risks / Trade-offs

- **Transitional look on untouched pages.** Pages keep old layouts with new
  tokens until their change ships (rounded-xl cards, gradient headings). →
  The mapping in D1 is chosen so nothing becomes illegible; browser QA walks
  every top-level page in both themes. Changes 2 to 5 follow.
- **Solid daisyUI alerts and badges with new colours** may look heavier than
  the prototype's washes. → D4 restyles `alert` to soft washes globally and
  stamps replace the status badges; remaining `badge-*` uses stay neutral.
- **Build-time font fetch** fails in builds without access to Google Fonts. →
  `next/font/google` falls back to the system stack in dev; for production,
  D6 names the `next/font/local` switch.
- **Font swap shift.** → `display: "swap"` with next/font's automatic
  fallback metrics keeps layout shift small; QA checks the dashboard and
  landing for visible jumps.
- **Season override left on.** A tester's `auktiva-season=on` persists in
  their browser. → It only affects that browser; `DESIGN.md` documents how to
  clear it.
- **Specificity of season overrides against daisyUI.** →
  the unlayered `:root[data-season=...]` rules win over the layered daisyUI themes; a QA check confirms
  the cranberry primary in light and dark.
- **Garland over sticky or fixed UI.** → It mounts inside scroll containers
  below the top bar with `pointer-events: none`; QA clicks a control under a
  bulb on desktop and phone.
- **Conflict with the in-progress `auction-custom-currencies-and-rules`
  change.** Its open tasks edit bid display surfaces and the item page. →
  This change only swaps wrappers and decorations there; whichever lands
  second rebases.

## Migration Plan

- No data or schema migration. Stored `auktiva-theme` values keep working
  (D1).
- Ship in one release. On rollback, revert the change; nothing persists
  except the optional `auktiva-season` key, which an older build ignores.
- `CHANGELOG.md` is generated by the release tooling; the commit message
  should describe the redesign foundation and the new Christmas layer.

## Delivery roadmap

This change is the first of five. Each ships on its own, in this order. No
Prisma schema change is expected in any of them unless the owner picks a
tokenised TV link (change 4).

1. **`bid-sheet-design-foundation`** (this change).
2. **`auction-lot-tickets-live-bids`.** Paper ticket primitive (off-white
   `#f9f6ef` in every theme, SVG-noise texture, dark ink scope via D2, side
   notches and stamp-perforated bottom as a CSS mask, shadow from the
   parent's `drop-shadow`, new-bid highlight as an inset glow that never
   replaces the paper). Red lot marker. Bid ladder with strike and write
   motion (reduced motion shows the result). `ItemCard` and `ItemListItem` as
   tickets (list view drops the ticket shape). Auction header sheet with the
   tally strip (`AuctionOverviewHeader`), "Your bids: N winning · M outbid",
   "Items with bids", and the auction sidebar. Server: `bid.service.ts`
   publishes the same `BidNewEvent` to `private-item-{itemId}` and
   `private-auction-{auctionId}` in one `publishToMany` call. Client: the
   auction page subscribes with `usePrivateAuctionChannel`, uses
   `useRealtimeSWRConfig` and `useOnRealtimeReconnect`, shows a "Live bids"
   connection indicator, and keeps polling when realtime is disabled or
   disconnected. `GET /api/auctions/[id]/details` adds the last three bids per
   item, with bidder names filtered by one shared visibility helper (today
   duplicated in `item.service.ts`). Christmas: kraft gift-tag lot numbers
   (three cuts, LOT/STEP label, punch hole, twine, the larger size) and the
   ribbon-striped ticket top edge. It also fixes the event-privacy bug below
   if it has not shipped separately.
3. **`item-bid-ticket-tear-off`.** Item page sheets, gallery, description and
   full bid history ladder; the "Place a bid" panel as the user's ticket with
   the stub form (serial Nº, "Lot NN · Your bid", amount, anonymous checkbox,
   Place bid); the Framer Motion tear sequence on a successful bid (give, tear
   along a shared ragged line, the torn stub tips and falls, the bid writes
   onto the sheet, a fresh form slides out), skipped under reduced motion;
   phone order (panel right after the photo) and a sticky bid bar above the
   tab bar while the form is off screen; the item-page hardcoded English
   ("No end date", `toLocaleDateString("en-US")`) moved to next-intl
   formatting in all five locales; the unused `BidForm.tsx`, `BidHistory.tsx`
   and `ItemSidebar.tsx` replaced or removed. It must sequence with the
   currency change's task 4.4 (bid display surfaces).
4. **`auction-tv-view`.** New full-screen route without app chrome, opened by
   "Open TV view" on the auction page: auction name, the top-bid total, bids,
   lots with bids, countdown, latest bid; paper tickets in a 5-wide grid,
   most recent bid first, with a Framer Motion `layout` (FLIP) move and a "New
   bid" stamp; the "Bid from your phone" join ticket in the last slot; the
   nine most recent lots when there are more than nine; full-screen button;
   cursor and controls hide after 3.5s idle. Bidder names always use the
   member view, never the item owner's view. Depends on change 2.
5. **`landing-dashboard-redesign`.** Landing sections in the bid-sheet look,
   with the hero's live example as a paper ticket. "Bid sheet" is the
   design's internal name only: user-facing copy never says "bid sheet"
   (owner decision, 2026-11-29). The hero keeps its current headline,
   "Free Auction Platform / Simple and Social" (`landing.json` `hero.title` and
   `hero.titleHighlight`, all locales unchanged). Copy changes are limited to
   what `PRODUCT.md` requires: no "free forever" or "no limits" (`freeForever`
   and the "100% free … No fees, no limits" hero description); "450+ auctions"
   is the only figure. The
   `ImpactVisualization` with the invented $124,500 replaced by a winners-list
   section; "Four simple steps" fixed to match the five rendered steps;
   landing navbar and footer; the dashboard header tally, my-bids rows and
   `AuctionCard`. All strings in en, de, es, hu and pl. Depends on change 2.

There is no separate Christmas change. Each change carries its own seasonal
pieces: the chrome layer here, tags and ribbon edges in 2, the TV in 4, and
snow and garland placement on the new hero in 5. Changes 3, 4 and 5 can run in
parallel once change 2 lands, apart from shared files (the auction page for
the "Open TV view" button, and the ticket primitive).

**Pre-existing privacy bug found during research.** In an auction whose
bidder visibility is "always anonymous", `bid.service.ts` sets
`isAnonymous: false` and fills `bidderName` with the bidder's real name on
the `bid:new` event, and the item page renders that name until its next
refetch (`[itemId].tsx` `handleNewBid`). The REST bid history correctly hides
it. The event payload should apply the auction's visibility (name `null` and
`isAnonymous: true` for anonymous auctions and anonymous bids). This must be
fixed before change 2 broadcasts the event to the whole auction channel; it
can ship first as a small direct fix.

## Decisions taken as recommendations

These were open when planning started. The plan assumes the recommended
answer; the owner confirms them at approval.

- **Christmas phasing:** fold the new seasonal layer into this foundation
  change rather than shipping a separate Christmas change first or last
  (roadmap item 5). A Christmas change on the old look would decorate
  components that are about to be replaced; one after the redesign would miss
  most of the season.
- **Base dark theme:** ship the prototype's navy night values (D1) as the
  dark theme, verified by browser QA. The unconfirmed "carbon-copy" rendition
  can retune the same tokens later without touching components.
- **Root `DESIGN.md` timing:** rewrite it in this change (D11).
