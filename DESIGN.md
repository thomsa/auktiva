---
name: Auktiva
description: Every item is a bid sheet and every bid a ruled line in ballpoint blue, so the room's state reads at a glance.
colors:
  desk: "#f2f5fa"
  desk-deep: "#e6ecf5"
  sheet: "#ffffff"
  ink: "#14213d"
  ink-2: "rgb(20 33 61 / 0.78)"
  ink-3: "rgb(20 33 61 / 0.66)"
  ink-4: "rgb(20 33 61 / 0.12)"
  hair: "rgb(20 33 61 / 0.1)"
  rule: "#c9dcf0"
  pen: "#1f3fbf"
  pen-hover: "#19339e"
  pen-wash: "#e9eefc"
  pen-ink: "#ffffff"
  marker: "#d7263d"
  win: "#0b7a43"
  win-wash: "#e4f4ea"
  outbid: "#a85106"
  outbid-wash: "#fdf0dd"
  closed: "#14213d"
  danger: "#b3192e"
  dark-desk: "#0d1424"
  dark-desk-deep: "#0a101d"
  dark-sheet: "#162038"
  dark-ink: "#e9eef9"
  dark-ink-2: "rgb(233 238 249 / 0.78)"
  dark-ink-3: "rgb(233 238 249 / 0.66)"
  dark-ink-4: "rgb(233 238 249 / 0.12)"
  dark-hair: "rgb(233 238 249 / 0.1)"
  dark-rule: "#2a3b60"
  dark-pen: "#9db0ff"
  dark-pen-hover: "#b9c7ff"
  dark-pen-wash: "#1e2b52"
  dark-pen-ink: "#0d1424"
  dark-marker: "#ff7487"
  dark-win: "#4fd398"
  dark-win-wash: "#11372a"
  dark-outbid: "#f6b25d"
  dark-outbid-wash: "#3a2a12"
  dark-closed: "#e9eef9"
  dark-danger: "#ff7a86"
  season-action: "#a51d36"
  season-desk: "#eef4f0"
  season-desk-deep: "#e0eae3"
  season-rule: "#d3e4d9"
  season-dark-action: "#9c2038"
  season-dark-desk: "#0a1712"
  season-dark-desk-deep: "#07110d"
  season-dark-sheet: "#12241d"
  season-dark-rule: "#24443a"
  season-dark-hair: "rgb(233 238 249 / 0.09)"
  season-dark-action-text: "#f06b82"
typography:
  display:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(42px, 5.6vw, 84px)"
    fontWeight: 900
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(32px, 4vw, 52px)"
    fontWeight: 900
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  page-title:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(28px, 3.4vw, 40px)"
    fontWeight: 900
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  figure:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 900
    letterSpacing: "-0.02em"
    fontFeature: "tnum, lnum"
  title:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 800
    lineHeight: 1.22
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  prose:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.65
  control:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1
  label:
    fontFamily: "Libre Franklin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.08em"
rounded:
  stamp: "4px"
  sheet: "6px"
  control: "6px"
  control-lg: "8px"
  dialog: "10px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  3xl: "32px"
  gutter: "clamp(16px, 3vw, 32px)"
  wrap: "1280px"
components:
  button-primary:
    backgroundColor: "{colors.pen}"
    textColor: "{colors.pen-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    # The fill moves 16% toward the ink (color-mix in oklab); in light this
    # is #1d3ba9. It follows a seasonal primary.
    backgroundColor: "#1d3ba9"
  button-default:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-default-hover:
    backgroundColor: "{colors.desk}"
  button-ghost:
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-ghost-hover:
    backgroundColor: "{colors.pen-wash}"
    textColor: "{colors.pen}"
  button-danger:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.danger}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
  alert-info:
    backgroundColor: "{colors.pen-wash}"
    textColor: "{colors.pen}"
    rounded: "{rounded.control}"
  alert-success:
    backgroundColor: "{colors.win-wash}"
    textColor: "{colors.win}"
    rounded: "{rounded.control}"
  alert-warning:
    backgroundColor: "{colors.outbid-wash}"
    textColor: "{colors.outbid}"
    rounded: "{rounded.control}"
---

# Design System: Auktiva

## Overview

**Creative North Star: "The Silent-Auction Bid Sheet, Made Live"**

Auktiva borrows the paper bid sheet that sits beside each lot at a charity fair. Content rests on clean white sheets laid on a pale blue desk. Bids are written in ballpoint blue, lot numbers and closing times are circled in red marker, and status is a rubber stamp. Organizers and guests should be able to read the state of the whole room at a glance: which lots have bids, which are empty, and where each bidder stands.

The system is dense but calm. There is one container (the sheet), one typeface (Libre Franklin) and one ink for bids (pen blue). Hierarchy comes from weight (400 to 900) and from rules: a 2px ink rule heads a ledger, and 1px pale-blue lines separate its rows. It rejects the category default of photo cards with a price pill on a grey grid.

The palette, type, focus and motion rules ship as one foundation in `src/styles/theme.css`, on Tailwind 4 and daisyUI 5. daisyUI's `light` and `dark` themes are customised in place, so the `data-theme` attribute and the Light, Dark and System preference (`auktiva-theme`) work as before. Pages that have not been redesigned yet pick the palette up through daisyUI's tokens. The bid ladder, paper tickets, the lot marker and the TV view arrive in later changes.

A seasonal layer dresses the hall for the Christmas fair from 20 November to 6 January. It adds decoration and recolours the action colour, and it never touches what a bid, a deadline or a status means.

**Key Characteristics:**

- White sheets on a pale blue desk, with a soft lift and a hairline border.
- Ballpoint blue for every bid amount, kept separate from the action colour.
- Red marker reserved for lot numbers, closing times, the brand ring and the "Your listing" stamp.
- Status shown as uppercase stamps with a 1.5px border in the status colour.
- Tabular lining figures on every amount, tally and ledger value.
- Flat surfaces, no button shadow, no noise, and a pen-blue focus outline.

## Colors

The palette is paper and inks: a cool white-and-blue paper ground, a navy writing ink, one ballpoint blue, one red marker, and two stamp-pad colours for status.

### Primary

- **Ballpoint Blue** (pen): the bid ink. Every bid amount and price, focus outlines, the caret, text selection and the current tab. It is also the default value of the action colour (daisyUI `primary`), which fills primary buttons.
- **Ballpoint Blue, pressed** (pen-hover): the darker blue of pressed bid ink. daisyUI `accent` takes this value. Primary buttons do not use it on hover: their fill moves 16% toward the ink (`#1d3ba9` in light), so the hover follows a seasonal primary too.
- **Blue Wash** (pen-wash): the tint behind ghost and menu hovers, the Live stamp and info alerts.
- **Action on white** (`--action-on-white`): the label of a white button on a coloured band (the landing closing call). It is the light action ink in every theme, `#1f3fbf` (8.33:1 on white), or `#a51d36` (7.42:1) in season, because the dark theme's light action colour would vanish on white.

### Secondary

- **Red Marker** (marker): lot numbers, closing times, the ring around the brand gavel and the "Your listing" stamp.

### Tertiary (status stamp pads)

- **Winning Green** (win, daisyUI `success`, on win-wash): Winning and Won stamps and success alerts. A winning current bid stays in the pen; the stamp beside it carries the standing. The Highest marker on the bid ladder arrives with the ladder in a later change.
- **Outbid Amber** (outbid, daisyUI `warning`, on outbid-wash): Outbid and Draft stamps and warnings. An outbid current bid stays in the pen.
- **Closed Navy** (closed): the Ended stamp.
- **Danger Red** (danger, daisyUI `error`): destructive buttons, invalid fields and field errors.

### Neutral

- **Pale Blue Desk** (desk, daisyUI `base-200`): the page background and the hover fill of default buttons.
- **Deep Desk** (desk-deep, `base-300`): photo placeholders, count badges and the neutral avatar.
- **Bond White** (sheet, `base-100`): every container, the top bar and the tab bar.
- **Ink Navy** (ink, `base-content`): body text and headings. daisyUI `secondary` and `neutral` also take the ink, so legacy uses of those roles read as navy rather than spreading a second accent.
- **Ink 78 / 66 / 12** (ink-2, ink-3, ink-4): secondary text, tertiary text and labels, and quiet borders. They are the ink at reduced alpha, never a new grey.
- **Legacy muted text:** pages not yet redesigned mute text with `text-base-content/50` and `/60`. `/40` joins them: all three read as ink-3 (66%) in `theme.css`, as do daisyUI's `label`, `fieldset-label` and table header and footer text, so they meet 4.5:1 on the sheet, the desk and the deep desk in both themes and in season (lowest: 4.79 on the light season's deep desk). `/30` and lighter are left for placeholders and decoration. Ended rows and cards fade their picture only (grayscale and 60–75% opacity on the image); their text stays at full strength and the Ended stamp or marker carries the state. Status washes built from utilities (`bg-warning/10`, `bg-success/10`, `bg-error/5` and so on) mix with the sheet rather than with transparent, so their text contrast does not depend on the surface below.
- **Hairline** (hair): container borders and chrome dividers.
- **Ruled Line** (rule): the pale blue line under ladder, ledger and tally rows.

### Dark theme

`data-theme="dark"` is a navy night sheet. The ink turns pale, the pen lifts to a light periwinkle, and text on filled buttons flips to the desk navy. Marker, status and danger colours are lightened so they keep their meaning and contrast, and the lift becomes a faint light ring. The values may be retuned after review without touching components.

### Tokens in code

daisyUI roles keep their usual classes (`bg-base-200`, `text-base-content`, `btn-primary`, `alert-success`). The extra tokens are Tailwind utilities that read a CSS variable at the element:

| Utility                                    | Variable                      | Use                                    |
| ------------------------------------------ | ----------------------------- | -------------------------------------- |
| `text-pen`, `bg-pen`, `border-pen`         | `--pen`                       | Bid amounts and prices                 |
| `bg-pen-hover`, `text-pen-hover`           | `--pen-hover`                 | Pressed bid ink                        |
| `bg-pen-wash`                              | `--pen-wash`                  | Hover tint, Live stamp, info           |
| `text-marker`, `border-marker`             | `--marker`                    | Lot numbers, closing times, brand ring |
| `border-rule`                              | `--rule`                      | Ledger and ladder row rules            |
| `border-hair`                              | `--hair`                      | Container borders, chrome dividers     |
| `text-ink-2`, `text-ink-3`, `border-ink-4` | from `--color-base-content`   | Text steps and quiet borders           |
| `bg-win-wash`, `bg-outbid-wash`            | `--win-wash`, `--outbid-wash` | Stamp pads and alerts                  |
| `text-closed`, `border-closed`             | `--closed`                    | The Ended stamp                        |
| `shadow-lift`, `shadow-lift-hover`         | `--lift`, `--lift-hover`      | Sheets at rest, hover and overlays     |
| `ease-paper`                               | `--ease`                      | The shared ease-out                    |

Redeclaring `--pen` or `--color-base-content` on an element re-themes every one of these utilities inside it.

### Named Rules

**The Two Inks Rule.** The bid ink (`--pen`, `text-pen`) and the action colour (daisyUI `primary`, `btn-primary`) are separate tokens with the same value outside the season. Amounts always use the pen and buttons always use `primary`, so the season can recolour buttons without touching a bid. Never colour a button with the pen, and never colour an amount with `primary`.

**The Red Marker Rule.** Red marker is only for lot numbers, closing times, the brand mark's ring and the "Your listing" stamp. Never use it for decoration, emphasis, other badges or headings.

**The Stamp Pad Rule.** Status colours mean one thing each: green is winning or won, amber is outbid or draft, navy is ended. A stamp's text and its 1.5px border share the status colour, and each stamp carries an icon or a label, so colour is never the only signal. Ended is navy, never red.

**The Danger Is Destructive Rule.** Danger red marks destructive actions only (Close auction, End bidding, Delete), plus invalid fields and their error text. It is never an accent and never a status.

**The Season Never Rewrites the Sheet Rule.** Under `data-season="christmas"` only the action colour (`--color-primary` and its content colour), the desk, the deep desk and the ruled line change, plus the sheet and hairline in dark mode. The action colour becomes cranberry (`season-action`). `--pen`, `--marker`, `--closed`, `--color-success`, `--color-warning` and `--color-error` keep their base values all year, so prices, closing times and stamps read the same in December.

## Typography

**Display Font:** Libre Franklin (with ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif)
**Body Font:** Libre Franklin
**Label Font:** Libre Franklin

**Character:** one honest grotesque, loaded as a variable font from 400 to 900. It reads like the printed form on a sheet and the bold of a felt pen. Heads run heavy (800 to 900) with tight negative tracking, and body text runs at 400 to 600.

The font is self-hosted with `next/font/google` in `src/pages/_app.tsx`, in the Latin and Latin Extended subsets, so German, Hungarian and Polish glyphs (ő, ű, ł, ą, ż) render in the face. It is served from `/_next/static/media` with `display: swap`, and no request leaves the app's origin. The font variable is set on `:root`, so portals such as toasts and dropdowns inherit it, and `font-sans` resolves to it.

### Hierarchy

The scale that new and redesigned surfaces use:

- **Display** (900, clamp(42px, 5.6vw, 84px), 0.98): the landing hero headline only.
- **Headline** (900, clamp(32px, 4vw, 52px), 1.04): landing section heads, max 20ch.
- **Page Title** (900, clamp(28px, 3.4vw, 40px), 1.08): app page titles.
- **Figure** (900, 26px; 21px on phones, tabular): tally values.
- **Title** (800, 16 to 17px, 1.22): sheet titles and lot titles.
- **Body** (400, 15px, 1.5): default UI text. **Prose** (400, 16px, 1.65, max 68ch) is for item descriptions.
- **Control** (600, 14px): buttons, nav links and selects; 13px small, 16px large.
- **Label** (800, 11px, 0.08em, uppercase): stamps, column heads, tally terms and table heads.

### Named Rules

**The Tabular Money Rule.** Every amount, count, tally value and ledger value uses `tabular-nums lining-nums`, so figures line up down a column like handwritten sums.

**The Weight Is Hierarchy Rule.** Hierarchy comes from weight and tracking in one family. Do not add a second typeface.

## Elevation & Depth

Depth is paper on a desk: nearly flat. daisyUI's depth and noise are off (`--depth: 0`, `--noise: 0`), so buttons, inputs and alerts carry no shadow or grain. Sheets carry a hairline border and a whisper of lift. Hover raises an interactive card slightly and deepens its shadow, as if the sheet is picked up. Popovers, dialogs and toasts use the hover lift. In dark mode the lift becomes a faint light ring.

### Shadow Vocabulary

- **Lift** (`shadow-lift`; `0 1px 0 rgb(20 33 61 / 0.05), 0 1px 2px rgb(20 33 61 / 0.06)`): every sheet at rest. Dark: `0 0 0 1px rgb(233 238 249 / 0.04)`.
- **Lift Hover** (`shadow-lift-hover`; `0 14px 28px -16px rgb(20 33 61 / 0.35), 0 2px 6px rgb(20 33 61 / 0.06)`): hovered cards, popovers, dialogs and the toast. Dark: `0 18px 30px -18px rgb(0 0 0 / 0.8), 0 0 0 1px rgb(233 238 249 / 0.08)`.
- **Field Border**: inputs, selects and textareas rest on a 1px border of ink at 55%, composited over the field's own sheet fill. 55% is the lowest whole step that meets 3:1 against the sheet, the desk and the deep desk in both themes, the season's desk tints included (light: 3.71, 3.39 and 3.12; light season: 3.33 on the green desk and 3.01 on its deep desk; dark and dark season: 5.14 or more). It darkens to 66% ink on hover.
- **Field Ring** (`0 0 0 3px` of the field colour at 18%): a focused input, select or textarea, with its border in pen blue (danger on an invalid field).
- **Focus Outline**: every other focusable element shows a 2px pen outline with a 2px offset, in and out of season. Links, ghost buttons and controls that daisyUI outlines in `currentColor` are pinned to the pen too. Menu items draw it inset. The outline appears at once rather than fading in, and controls that appear only on hover (`group-hover:opacity-100`, such as card Edit links, gallery arrows and the image-upload overlay) also appear while keyboard focus is on them or inside their group.

### Named Rules

**The Paper-On-Desk Rule.** Surfaces are flat at rest. Lift is soft and diffuse, never a hard offset. Depth responds to hover and to overlays only.

**The Calm Motion Rule.** Transitions use the shared ease (`ease-paper`, `cubic-bezier(0.16, 1, 0.3, 1)`): 180ms for colour and border, 120ms for the 1px button press. When the system asks for reduced motion, every animation and transition collapses to its end state, so nothing is left hidden or half-drawn.

## Shapes

Corners are gently cut paper. daisyUI's shape tokens carry them: `--radius-box` and `--radius-field` are 6px (sheets, cards, alerts, buttons and fields), and `--radius-selector` is 4px (checkboxes, toggles, badges and stamps). Large buttons, popovers and the toast round to 8px, and dialogs to 10px. Avatars and the notification count are round. Borders are 1px (`--border`).

The hand-drawn forms are the red marker ring around the brand gavel (an open, slightly overshooting circle with a round cap), and, arriving with the bid ladder and paper tickets, the struck bid line, the tilted lot numeral and the perforated tear-off edge.

## Components

daisyUI component classes stay in use (`btn`, `input`, `alert`), tuned in `src/styles/theme.css`. The shared React primitives in `src/components/common` and `src/components/ui` add only what the tuning cannot.

### Buttons

Firm, printed and confident. Use daisyUI's `btn` classes or the `Button` component (`src/components/ui/button.tsx`).

- **Shape:** 6px radius (`--radius-field`), 1px border, Control type (600, 14px). Heights are 40px by default, 34px small (`btn-sm`, 13px label) and 52px large (`btn-lg`, 16px label, 24px side padding, 8px radius). `btn-xs` stays 24px and `btn-xl` 56px with an 8px radius. The small and large values are set by `Button`, keyed off the class.
- **Primary** (`btn-primary`): the action colour fill with its content colour. On hover the fill moves 16% toward the ink: darker in light, lighter in dark. It turns cranberry in season, because it reads `primary`, never the pen.
- **Default** (`btn` alone): a sheet fill, ink text and a 12% ink border. On hover the border goes to 30% ink and the fill to the desk.
- **Ghost** (`btn-ghost`): transparent, ink text; on hover, focus and press a blue wash with pen text.
- **Danger** (`btn-error`): a sheet fill with danger text and a 40% danger border; on hover an 8% danger tint and a full danger border. Destructive actions only. Its outline, soft, dash, ghost and link variants keep daisyUI's look.
- **Press, focus, loading:** press nudges the button down 1px (120ms). Focus is the 2px pen outline. No button has a shadow. While `isLoading`, `Button` is disabled, sets `aria-busy` and shows a small spinner with the loading label.

### Status stamps

Rubber stamps, not pills: `StatusBadge` (`src/components/common/StatusBadge.tsx`).

- **Style:** 24px tall, 8px side padding, 4px radius (`--radius-selector`), a 1.5px border in `currentColor`, Label type (800, 11px, 0.08em, uppercase) and a 13px icon. `size="xs"` is 20px with a 10px label and 11px icon; `size="md"` is 28px with a 12px label and 14px icon.
- **Standings** (`status`, labels from the `status` messages):

| Key       | Stamp   | Colour                      | Icon           |
| --------- | ------- | --------------------------- | -------------- |
| `winning` | Winning | win on win-wash             | trophy         |
| `won`     | Won     | win on win-wash             | crown          |
| `outbid`  | Outbid  | outbid on outbid-wash       | alert triangle |
| `ended`   | Ended   | closed navy on the sheet    | flag           |
| `lost`    | Lost    | ink-3 on the sheet, dashed  | x              |
| `active`  | Live    | pen on pen-wash, with a dot | none           |

- **Live dot:** a 7px dot in `currentColor` pulsing on a 2s loop (`animate-pulse`). Under reduced motion it holds still at full strength.
- **Icon-only marker** (`iconOnly`): a 20px square stamp with the 11px icon (the Live dot for `active`) and the same colours and border, for the corner of a thumbnail or a sidebar row. The label stays as visually hidden text and a `title`, so it is still announced and shown on hover, and long labels in German, Spanish, Hungarian or Polish never spill over a name. Where a row already shows Won or Lost, it needs no Ended corner marker.
- **Faded rows:** a row or card that fades because its item or auction ended fades its picture only, never its text, stamp or marker, so everything readable keeps 4.5:1.
- **Label override:** a status stamp takes an optional `label` for wording that speaks about an auction rather than an item (`auction.card.ended`, `auction.overview.status.live`), so grammatical gender and the auction's own words (German "Läuft", Spanish "Finalizada") are kept.
- **Ended is never red:** every ended or closed indicator uses the `ended` stamp, its icon-only marker or `text-closed`; danger red stays for destructive actions and errors.
- **Variants** (`variant` with a `label` from the caller's existing translation key): `draft` (outbid amber, dashed, eye-off icon), `mine` (Your listing, marker red on the sheet) and `role` (ink-2 on the sheet). No icon on `mine` and `role`.
- **Contrast:** every stamp's text meets 4.5:1 against its own pad in both themes; the lowest is Winning in light at 4.75:1.

### Prices

`PriceDisplay` (`src/components/common/PriceDisplay.tsx`) sets an amount in the pen (`text-pen`), bold, with `tabular-nums lining-nums` and no wrapping, so stacked amounts align in columns. It never takes `primary`.

Amounts set inline follow the same rule: `text-pen tabular-nums lining-nums` in Libre Franklin, never `font-mono` and never a status colour (the stamp beside the amount carries the standing). Counts and tallies take tabular lining figures in ink.

### Inputs

daisyUI `input`, `select` and `textarea`, tuned in `theme.css`.

- **Style:** 44px tall (`input`, `select`), 6px radius, sheet fill, and a 1px border of ink at 55%, the lowest step that meets 3:1 on the sheet, the desk and the deep desk in both themes (see Field Border). Hover raises it to 66% ink. A default-size button joined to a field (`join-item`, such as the currency prefix on the bid form) takes the same 44px height.
- **Focus:** the border turns pen blue with a 3px ring of the field colour at 18%, and the caret is pen blue.
- **Error:** `aria-invalid="true"` and daisyUI's `input-error` (and `select-error`, `textarea-error`) look the same: a danger border at rest, on hover and on focus, with a danger ring. The error text below the field (a `label-text-alt` hint, a `label` child, or an error paragraph with `role="alert"`) is danger red and leads with the 1.15em alert-circle icon, drawn centrally by `theme.css`, so colour is never the only signal.

### Alerts and empty states

- **Alerts** (`AlertMessage`): soft washes in the status colour instead of solid fills: pen on pen-wash (info), win on win-wash (success), outbid on outbid-wash (warning) and danger on a 10% danger tint (error). 6px radius, 12px by 14px padding, 14px 600 text and a 19px icon aligned to the first line. Errors are `role="alert"`, the others `role="status"`.
- **Empty state** (`EmptyState`): centred, 48px vertical padding, a 56px desk tile with a hairline border and the icon in ink-3, a Title (800, 17px) and one line of 15px ink-2 text at most 28rem wide, then the action 24px below.

### Toast

A small sheet that rests above everything: `ToastProvider` and `useToast` (`src/components/ui/toast.tsx`).

- **Style:** sheet fill, hairline border, 8px radius and the Lift Hover shadow. The message is 14px 600 ink, after an 18px status icon: win for success, danger for error, outbid for warning and pen for info. A 32px ghost close button with the `Close` label ends the row, and a click anywhere on the toast also dismisses it.
- **Placement:** centred at the bottom, 24px up, between 288px and 448px wide, from 768px. Under 768px it spans the screen less 12px each side and sits 80px plus `env(safe-area-inset-bottom)` up, 16px clear of the 64px phone tab bar. Toasts stack 8px apart.
- **Behaviour:** each enters with a 10px rise and fade (450ms, shared ease) and leaves after 4 seconds. Under reduced motion it appears in place. Two visually hidden live regions are always mounted: an assertive one for errors and a polite one for everything else. They hold only the message, so each toast is announced once and its close button never with it. The visible stack is not a live region; its toasts and close buttons stay readable and keyboard reachable.

## Layout

Signed-in pages sit on the flat desk (`bg-base-200`) under a sticky 64px top bar. `PageLayout` centres the content in a wrap of at most 1280px with a side gutter of `clamp(16px, 3vw, 32px)`, never less than the side safe area (`env(safe-area-inset-left/right)`, for iPhone landscape), the same wrap the top bar's content uses, so the brand mark and the page content share one left edge. Pages pad 28px at the top and 64px at the bottom. On phones (under 768px) the bottom padding grows to 80px plus the bottom safe area, so the last row clears the tab bar and stays tappable. A narrower `maxWidth` (forms and settings) keeps the same gutter inside its own width.

There are no blurred background shapes, gradients or washes on the desk. The landing hero keeps its own until the landing redesign.

The item page composes its own chrome: the top bar, then a row of `calc(100vh - 64px)` holding the items sidebar and a `<main>` that is the page's own scroll container. It sits on the same desk; the row is padded by the side safe areas, and under 768px its content ends 80px plus the bottom safe area up, clear of the tab bar.

Sticky toolbars inside a page (bulk edit, CSV import) stick at 64px, under the top bar, on a solid sheet or desk fill, from 768px; on phones they are too tall to stick and stay in the flow.

The page canvas and the item page's scrolling `<main>` are `relative`, so a decoration (the seasonal garland) can mount at the top of the content and scroll away with it.

## Navigation

- **Top bar** (`src/components/layout/navbar.tsx`): sticky, 64px, bond-white (`bg-base-100`) with a hairline bottom border (`border-hair`), `z-50`. Its content sits in the 1280px wrap.
- **Brand:** a 21px 900-weight wordmark with -0.02em tracking beside the brand mark: a 36 by 34px box holding the hand-drawn red marker ring (an inline SVG path, 2.4px stroke, round cap, in `text-marker`) around a 17px gavel in ink, tilted -12deg. On hover the gavel swings to -30deg over 300ms; under reduced motion it stays put. The brand links to the dashboard. The ring is the only marker-coloured element in the chrome, and the mark's box is `relative` so a seasonal sprig can sit against it.
- **Links** (768px and wider): Dashboard, My listings, My bids and, for auction admins only, Auction admin. Each is 40px tall with a 6px radius, 14px 600 in `ink-2`, an 18px icon, and a pen wash with pen text on hover. Between 768px and 1023px the links show their icons only (40px square), named by `aria-label` and `title`; the label returns from 1024px.
- **Current page:** the current link turns ink and carries a 3px pen bar with rounded ends, flush with the bottom of the bar (12px below the link), and `aria-current="page"`. Auction and item pages count as the Dashboard section; the auction admin page marks Auction admin.
- **Bell and theme toggle:** 40px round ghost buttons in `ink-2`. The unread count is a small primary badge (never marker); on phones and on desktop the bell's label is visually hidden text rather than `aria-label`, so the count is part of the button's name.
- **User button and menu:** a 44px round-ended button with the avatar, the user's name from 1280px, and a chevron in `ink-3`; pen wash on hover. The menu is a 256px popover on the sheet with an 8px radius, a hairline border and the hover lift. It opens with "Signed in as" in 13px `ink-3` over the email in 14px bold ink, then Dashboard, Bid history, Settings, Auction admin (admins only), Documentation, Feedback and Sign out, with hairline dividers and the app version last. Items take the shared menu style: pen wash on hover and an inset pen outline on keyboard focus. Icons are 16px in `ink-3`.
- **Phones (under 768px):** the bar keeps the brand and the bell; the links move to the tab bar, and the theme toggle and user menu live on the Profile (settings) page.

## Phone tab bar

`src/components/layout/mobile-bottom-nav.tsx`, under 768px only. It is fixed to the bottom, bond-white with a hairline top border, `z-50`. Four equal tabs (Dashboard, My listings, My bids, Profile) sit in a 64px row, and the bar adds `env(safe-area-inset-bottom)` as bottom padding, so the tabs stay above a phone's home indicator, and the side insets as side padding. Each tab is a 22px icon over an 11px 600 label, 3px apart, in `ink-3`; the current tab is pen blue with `aria-current="page"`. Auction and item pages mark the Dashboard tab. Long labels (Polish "Moje przedmioty", German "Meine Gebote" at 320px) wrap to a second line at 11px with 1.1 leading instead of truncating; two lines still fit the 64px bar, and each tab stays a full-height tap target.

The safe-area inset is only reported by iOS when the page's viewport meta includes `viewport-fit=cover`, so `src/pages/_app.tsx` sets `width=device-width, initial-scale=1, viewport-fit=cover`. Zoom stays enabled. With `cover`, iPhone landscape also reports side insets: the top bar's wrap, the page wrap, the tab bar, the item page row, the landing navbar and the landing page all keep their content clear of them.

## Header sheet

`HeaderSheet` (`src/components/common/HeaderSheet.tsx`) opens the dashboard, auction, My bids, My listings and auction admin pages. It is a `<section>` on the sheet: bond white, a hairline border, `shadow-lift`, a 6px radius (`rounded-box`) and 20px padding on phones, 24px by 28px from 640px. Callers pass the layout of its content through `className` (for example a row that stacks on phones) and the spacing below it (`mb-8`). It is `relative` and never clips its overflow, so a decoration (seasonal holly) can sit on its edge; decorations mount inside the component, so call sites stay unchanged.

`HeaderSheetIcon` is the tile beside the title: 48px, a 6px radius, a pen-wash fill and a 28px pen icon, hidden from assistive technology. It replaces the old gradient and tinted tiles.

On the auction page the back link sits on the desk above the sheet, and the auction name and its overview sit inside it.

## Seasonal layer

The Christmas layer dresses the hall for the Christmas fair. It is active from 20 November to 6 January inclusive, by the visitor's local date, and it never changes what a bid, a deadline or a status means.

- **Resolution:** `resolveSeason(date, override)` in `src/lib/season.ts` decides. `_document.tsx` runs the inline script built from it before first paint, ahead of the unchanged theme logic, and sets `data-season="christmas"` on `<html>`. Seasonal colours and the garland padding are plain CSS on that attribute, so they are right on the first frame.
- **Override:** `localStorage["auktiva-season"]` forces the layer: `on` shows it on any date, `off` hides it in season, and any other value, or none, lets the date decide. It has no UI; it is a hook for QA and support. To clear it, run `localStorage.removeItem("auktiva-season")` in the browser console (or delete the key under Application, Local storage) and reload.
- **Colours** (`src/styles/christmas.css`, imported unlayered after `globals.css` so it wins over daisyUI's theme selectors): the action colour turns cranberry, `#a51d36` in light and `#9c2038` in dark, both with white labels (7.42:1 and 7.84:1). Where the action colour is text in dark season (links, tinted icons, soft and outline badges and buttons), it is the lighter `season-dark-action-text` (`#f06b82`, `--season-action-text`): 5.50:1 on the pine sheet and 6.23:1 on the desk, because the dark fill reads at about 2:1 as text. Gradient text that starts, passes through or ends on the action colour (`bg-clip-text` with `from-`, `via-` or `to-primary`: wordmarks, hero headings, avatar initials) uses the same text cranberry for that stop. With the season on but no `data-theme` yet (storage blocked, so the theme script cannot run), a `prefers-color-scheme: dark` fallback applies the dark season tokens. The desk becomes `#eef4f0` (deep desk `#e0eae3`) and the ruled line `#d3e4d9`; in dark the desk is `#0a1712` (deep `#07110d`), the sheet `#12241d`, the ruled line `#24443a` and the hairline 9% ink. The pen, the red marker, the closed navy, the stamp washes and the success, warning and danger colours never change; `src/styles/christmas-tokens.test.ts` fails if a seasonal rule declares one.
- **Decorations** (`src/components/seasonal/`): each renders nothing outside the season, is `aria-hidden`, absolutely placed and takes no pointer events, so a link under a bulb still works and a screen reader announces none of it. They read the attribute through `useSeason()` (`useSyncExternalStore` with a `null` server snapshot), so they mount after hydration without a mismatch.
  - **Garland** (`SeasonGarland`): fairy lights on a twisted wire, three bulbs to each swag, each socket clamped on the curve and tilted with its slope, in a fixed pseudo-random order. Swags are 156px wide with an 18px sag, 116px and 14px under 700px, and the string is laid out again when its container resizes. It hangs at the top of each page's scroll container (`PageLayout`'s `<main>`, spanning the window; the item page's scrolling `<main>`; under the landing navbar at 72px), so it scrolls away with the content. Those containers take 64px of top padding in season (54px under 640px, where the garland is 46px tall), the layer's one layout change. Bulbs twinkle over 2.4 to 4.4s and hold steady under reduced motion.
  - **Holly** (`HeaderHolly`): 78 by 48px on the top right edge of every header sheet, tilted 8deg (70 by 44px under 640px).
  - **Brand sprig** (`BrandSprig`): a 26 by 17px holly sprig on the top right of the brand mark's ring.
  - **Gift scene** (`GiftScene`): two wrapped gifts, a fir sprig and a blank gift tag, at most 280px wide, below the auction page's sidebar cards from 1024px; hidden on narrower screens.
  - **Paper snow** (`PaperSnow`): 16 outline snowflakes drifting down the landing hero only; not rendered under reduced motion.
- **Never:** a seasonal greeting, a wash over the sheets, recoloured prices or stamps, or a decoration that sits on content. Lot tickets and ribbon edges arrive with the lot marker in a later change.
