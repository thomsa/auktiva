# Tasks

Dependencies and parallelism:

- Group 1 is the shared foundation. It owns `src/styles/theme.css` (new),
  `src/styles/globals.css` and `src/pages/_app.tsx`, and fixes the token
  contract in design.md D1 to D3. Everything else starts after task 1.2.
- Groups 2 (primitives) and 3 (chrome) touch disjoint files and can run in
  parallel after group 1.
- Group 4 (season) depends on groups 1 and 3: it mounts decorations in the
  navbar, `PageLayout`, `HeaderSheet` and the item page, which group 3 owns
  first. Run it after group 3 lands, in the same worktree or rebased on it.
- Root `DESIGN.md` has one writer at a time: group 1 writes the foundation
  sections, then groups 2, 3 and 4 each append their own sections in order.
- Group 5 is integration and browser QA on the combined result.

Prerequisites:

- Node from `.nvmrc` (22.21.1), `npm ci`, `npm run db:generate`, a local
  SQLite database seeded with `npm run seed:test-db`, and network access for
  `next/font` at build time.
- The prototype at `prototypes/bid-sheet/` is the visual reference. Run it
  with `node prototypes/bid-sheet/serve.mjs` (http://127.0.0.1:4321/) on its
  own port. Do not edit anything under `prototypes/`, `.impeccable/` or
  `.claude/launch.json`.

UI note: groups 1 to 4 change components, styles and layout. Per AGENTS.md,
each developer loads `design-taste-frontend` before editing UI code and names
the guidance applied in the handoff. Keep the existing Auktiva flows,
accessible controls, responsive layouts and next-intl strings. No new
user-facing strings are expected; if one is needed, add it to `en`, `de`,
`es`, `hu` and `pl` together.

## 1. Theme and token foundation

Owner files: `src/styles/theme.css` (new), `src/styles/globals.css`,
`src/pages/_app.tsx`, root `DESIGN.md`.

- [ ] 1.1 Create `src/styles/theme.css` with daisyUI 5 `light` and `dark` theme overrides using the D1 mapping, shape and depth values, and import it from `globals.css`. Verify with `npm run build` and, in the running app, that `--color-primary` computes to `#1f3fbf` under `data-theme="light"` and `#9db0ff` under `data-theme="dark"`, and that a stored `auktiva-theme=dark` still renders dark (visual-design-system: "Existing preference is kept").
- [ ] 1.2 Add the extra tokens and `@theme inline` utilities from D2 (`pen`, `pen-hover`, `pen-wash`, `marker`, `rule`, `hair`, `ink-2`, `ink-3`, `ink-4`, `win-wash`, `outbid-wash`, `closed`, `shadow-lift`, `shadow-lift-hover`, `ease`). Verify that `text-pen` and `text-ink-2` inside an element that redeclares `--pen` and `--color-base-content` pick up the scoped values (a temporary test element in the browser, removed afterwards).
- [ ] 1.3 Add the D4 component tuning (buttons, ghost, inputs, soft alerts, menus) and the D10 globals (focus-visible outline, selection, caret, reduced-motion rule) in `theme.css`. Verify on `/settings` and `/auctions/create` that default, primary, ghost and danger buttons, inputs and alerts match the prototype's `auktiva.css` values in both themes, and that tabbing shows the pen outline (visual-design-system: "Tabbing through the top bar").
- [x] 1.4 Load Libre Franklin with `next/font/google` in `_app.tsx` per D6 (latin and latin-ext, swap, root-level variable) and set `--font-sans`. Verify that the Network panel shows the font from `/_next/static/media` with no request to Google, that a toast and a dropdown (portals) render in Libre Franklin, and that Hungarian and Polish pages render ő, ű, ł, ą, ż in the face (visual-design-system: "Font is served by the app", "Extended Latin glyphs").
- [ ] 1.5 Rewrite the root `DESIGN.md` frontmatter and its Overview, Colors (with the Two Inks, Red Marker, Stamp Pad, Danger and Season rules), Typography, Elevation and Shapes sections from `prototypes/bid-sheet/DESIGN.md`, describing the shipped foundation per D11. Verify that it no longer mentions indigo, pink or stock daisyUI themes, contains no seasonal greeting, and that `npx prettier --check DESIGN.md` passes.
- [x] 1.6 Add a short "Theming" subsection to `docs/content/developers/architecture.mdx` naming `theme.css`, the token utilities and the two-inks rule. Verify the docs page renders in the Nextra dev build or that `npx prettier --check` passes on the file.

## 2. Shared primitives

Owner files: `src/components/common/StatusBadge.tsx`, `PriceDisplay.tsx`,
`AlertMessage.tsx`, `EmptyState.tsx`, `src/components/ui/button.tsx`,
`src/components/ui/toast.tsx`. Starts after 1.2.

- [ ] 2.1 Turn `StatusBadge` into the D5 stamp with backward-compatible props and status keys (Ended navy, Lost dashed muted ink, `active` as the Live stamp with a dot that holds still under reduced motion), an optional `label` override for callers with their own wording, an `iconOnly` marker for compact corners, and a `variant` prop for `draft`, `mine` and `role` that takes its label from the caller's translation key. The shared component had no call sites at the start, so use it for the existing status indicators: the inline badges on `/history`, `/listings` and the dashboard, and the Ended/Live indicators in `AuctionCard`, `AuctionOverviewHeader`, `AuctionSidebar`, `ItemCard`, `ItemListItem`, `ItemSidebar`, `ItemsSidebar`, the item page and the results page (auction-level stamps keep their `auction.*` labels). Verify with `npx tsc --noEmit`, and in the browser on those pages that Winning, Outbid, Won, Lost, Ended and Live render as stamps in both themes, with no overflow in de, es, hu or pl (visual-design-system: "Ended is not red", "Outbid stamp", "Status stamps in dark mode").
- [ ] 2.2 Render `PriceDisplay` in `text-pen` with tabular lining figures. It has no call sites, so also give the inline bid amounts and prices (dashboard, listings, history, stats cards, results, item page, item and auction sidebars, `ItemCard`, `ItemListItem`, `BidForm`, `BidHistory`) `text-pen tabular-nums lining-nums` in Libre Franklin instead of `text-primary`, status colours or `font-mono`. Verify with `grep -rn "PriceDisplay|font-mono" src` and a DOM probe that rendered amounts compute to the pen colour with tabular figures, in and out of season, and that stacked amounts align in columns (visual-design-system: "Figures line up", "Amount and button in the season").
- [ ] 2.3 Apply the class changes D4 does not cover in `button.tsx`, `AlertMessage.tsx` (soft wash variants with icons), `EmptyState.tsx` and `toast.tsx` (sheet with lift-hover, 8px radius, clear of the phone tab bar). Verify a success, error and info toast and an empty state on `/listings` in both themes, and that toasts sit above the tab bar at 375px width.
- [ ] 2.4 Append the Buttons, Status stamps, Inputs and Toast sections to the root `DESIGN.md` after 1.5. Verify that the documented values match the shipped CSS.

## 3. Global chrome

Owner files: `src/components/layout/navbar.tsx`,
`src/components/layout/mobile-bottom-nav.tsx`,
`src/components/common/PageLayout.tsx`,
`src/components/common/HeaderSheet.tsx` (new),
`src/components/common/index.ts`, the chrome block (background blobs and
wrapper classes only) of `src/pages/auctions/[id]/items/[itemId].tsx`, the
header wrappers of `src/pages/dashboard.tsx`, `history.tsx`, `listings.tsx`,
`auctions/admin.tsx` and `auctions/[id]/index.tsx`, and the blob markup in
the pages listed in 3.5. Starts after 1.3.

- [x] 3.1 Rebuild the top bar in `navbar.tsx` per D9 (marker-ring brand mark with hover tilt, nav links with the pen current-page bar and `aria-current`, bell, theme toggle and user menu restyled, gradient wordmark removed). Verify at 1280px and 768px for a regular user and an auction admin that every link, the bell count and the user menu entries match the current navbar (app-chrome: "Desktop top bar", "Unread count", "Non-admin", "Auction pages belong to the dashboard section").
- [ ] 3.2 Rebuild the phone tab bar in `mobile-bottom-nav.tsx` per D9 with `aria-current` and the safe-area inset. Verify at 375px in a device emulator with a bottom inset that tabs sit above the inset and that the current tab is pen blue (app-chrome: "Notch phone").
- [x] 3.3 Update `PageLayout.tsx` (desk background, no blobs, 1280px wrap and gutter, page padding, tab-bar clearance) and remove the blobs from the item page's chrome block without changing its layout or scroll container. Verify at 1600px that content is centred within 1280px with no blurred shapes, and at 375px that the last dashboard row is fully tappable above the tab bar (app-chrome: "Wide screen", "Last row stays reachable").
- [x] 3.4 Add `HeaderSheet` per D9 and swap it in for the `christmas-overview-header` and `christmas-dashboard-header` wrappers on the dashboard, auction, My bids, My listings and auction admin pages, replacing the gradient icon tiles with the pen-wash tile. Verify that each page's header content and actions are unchanged and sit inside the sheet in both themes (app-chrome: "Auction page header").
- [x] 3.5 Remove the two blurred background blobs from `a/[id].tsx`, `auctions/[id]/invite.tsx`, `forgot-password.tsx`, `invite/[token].tsx`, `login.tsx`, `maintenance.tsx`, `register.tsx`, `reset-password.tsx` and `verify-email.tsx`. Verify with `grep -rln "blur-\[128px\]" src` that only `src/components/landing/Hero.tsx` remains, and that each page still renders its form in both themes.
- [ ] 3.6 Append the Layout, Navigation, Phone tab bar and Header sheet sections to the root `DESIGN.md` after 2.4. Verify that the documented sizes match the shipped components.

## 4. Christmas layer

Owner files: `src/lib/season.ts` and `src/lib/season.test.ts` (new),
`src/styles/christmas.css`, `src/styles/christmas-tokens.test.ts` (new),
`src/pages/_document.tsx`, `src/components/seasonal/*` (new files; delete
`ChristmasDecor.tsx`), and the mount or removal lines in `navbar.tsx`,
`PageLayout.tsx`, `HeaderSheet.tsx`, `src/pages/auctions/[id]/index.tsx`,
`src/pages/auctions/[id]/items/[itemId].tsx`, `src/pages/dashboard.tsx`,
`src/pages/a/[id].tsx`, `src/components/landing/Hero.tsx`,
`src/components/landing/Navbar.tsx`, `src/components/item/ItemCard.tsx`,
`src/components/item/ItemListItem.tsx` and
`src/components/auction/AuctionCard.tsx`. Starts after group 3.

- [x] 4.1 Add `src/lib/season.ts` with `resolveSeason(date, override)` and the inline script string built from it, per D7. Add `src/lib/season.test.ts` covering 19 Nov (off), 20 Nov (on), 31 Dec (on), 6 Jan (on), 7 Jan (off), 15 June with override `on` (on), 10 Dec with override `off` (off) and an unknown override value (auto). Verify with `npx tsx --test src/lib/season.test.ts` (seasonal-theming: "First day", "Day after the window", "Window spans the new year", "Forced on in summer", "Forced off in December").
- [x] 4.2 Use the helper's script in `_document.tsx`, keeping the theme logic and its order unchanged. Verify that setting `localStorage["auktiva-season"]` to `on` and `off` and reloading toggles `html[data-season]` before first paint, with no flash of the other state.
- [ ] 4.3 Rewrite `src/styles/christmas.css`: the D7 token overrides for light and dark, the decoration styles ported from `prototypes/bid-sheet/assets/css/christmas.css` (garland, holly, sprig, gift scene, paper snow), the garland top padding on the page scroll containers (64px, 54px under 640px), the gift scene hidden under 1024px, and steady bulbs and no snow under reduced motion. Remove every old trees, Santa, wash, card and flake rule. Add `src/styles/christmas-tokens.test.ts`, which fails if a seasonal selector declares `--pen`, `--marker`, `--closed`, `--color-success`, `--color-warning` or `--color-error`. Verify with `npx tsx --test src/styles/christmas-tokens.test.ts` and by measuring that cranberry primary labels meet 4.5:1 in both themes (seasonal-theming: "Prices and stamps in season", "Action colour in season").
- [x] 4.4 Add `src/components/seasonal/` per D8: `useSeason.ts`, `SeasonGarland.tsx` (deterministic bulbs on a twisted wire, re-laid out on resize), `HeaderHolly.tsx`, `BrandSprig.tsx`, `GiftScene.tsx`, `PaperSnow.tsx` and `index.ts`. Each renders nothing outside the season and is `aria-hidden` with no pointer events. Verify with `npx tsc --noEmit` and with no hydration warnings in the browser console when the season is on and off.
- [x] 4.5 Mount the decorations per D8 (garland in `PageLayout`, the item page's scrolling `<main>` and under the landing navbar; sprig in the navbar brand; holly in `HeaderSheet`; gift scene in the auction page's scene slot; snow in the landing `Hero`), then delete `ChristmasDecor.tsx` and every `ChristmasScene`, `ChristmasFlake` and orphaned `christmas-*` hook class. Verify that `grep -rn "ChristmasScene\|ChristmasFlake\|ChristmasDecor" src` returns nothing and walk the seasonal-theming scenarios "Auction page on desktop", "Auction page on a phone", "No greeting", "Clicking through the garland", "Screen reader", "Garland scrolls with the page", "Reduced motion in season" and "Inactive layer".
- [ ] 4.6 Append the Seasonal layer section to the root `DESIGN.md` after 3.6, including the `auktiva-season` override and how to clear it, and with no greeting line. Verify that it matches the shipped behaviour.

## 5. Integration and verification

Runs on the combined result of groups 1 to 4 in the change's worktree, with
its own port and SQLite database.

- [ ] 5.1 Run `npm ci`, `npm run db:generate`, `npm test` (which runs `tsx --test` over `src/**/*.test.ts` and `scripts/**/*.test.ts`, including the two new test files), `npm run lint`, `npx tsc --noEmit`, `npx prettier --check` on the changed files (a repo-wide `npm run format:check` also scans the uncommitted `prototypes/` and `.impeccable/` files) and `npm run build`. Verify that all pass, and report exact commands, results and any baseline failures that exist on `main` (4a06dcc).
- [ ] 5.2 Browser QA with seeded data and at least two accounts (an auction owner and a bidder with winning and outbid items). Cover the landing page, dashboard, auction page (grid and list), item page, My bids, My listings, settings, auction admin, login and a public auction page, each in light, dark and system themes; with the season forced on and off in both themes; at 375px, 768px, 1280px and 1600px widths; with reduced motion; with keyboard-only navigation of the top bar, tab bar and user menu; and in the `hu` and `pl` locales. Collect screenshots for each state and check every app-chrome, visual-design-system and seasonal-theming scenario.
- [ ] 5.3 Check contrast for primary buttons (blue and cranberry), body text, `ink-3` labels and every stamp in both themes with an automated checker (for example axe in the browser) or measured values. Verify that every pair meets the visual-design-system "Readable contrast in both themes" thresholds and report the measured ratios.
- [ ] 5.4 Smoke-check pages this change does not redesign (create auction, create and edit item, members, results, settings, CSV import, bulk edit, history) in both themes for illegible text, invisible icons or broken layout caused by the D1 mapping (`text-secondary`, `text-accent`, gradients, `badge-*`). Verify that none is found, or fix it in the token mapping, not page by page.

## Workflow follow-up

- Hand the verified commit to `publisher` after QA and browser QA pass for the same revision.
- Archive the change after release, then plan `auction-lot-tickets-live-bids` (see design.md, "Delivery roadmap").
