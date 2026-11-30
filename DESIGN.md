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
  season-fir: "#2f7a59"
  paper: "#f9f6ef"
  paper-deep: "#f1ece2"
  paper-edge: "rgb(232 225 210 / 0.55)"
  paper-pen: "#1d3bb5"
  paper-marker: "#c41f36"
  paper-win: "#0a6b3b"
  paper-outbid: "#a14d06"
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
  paper: "3px"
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
  paper-ticket:
    # The same paper and dark ink in light, dark and season.
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.paper}"
---

# Design System: Auktiva

## Overview

**Creative North Star: "The Silent-Auction Bid Sheet, Made Live"**

Auktiva borrows the paper bid sheet that sits beside each lot at a charity fair. Content rests on clean white sheets laid on a pale blue desk. Bids are written in ballpoint blue, lot numbers and closing times are circled in red marker, and status is a rubber stamp. Organizers and guests should be able to read the state of the whole room at a glance: which lots have bids, which are empty, and where each bidder stands.

The system is dense but calm. There is one container (the sheet), one typeface (Libre Franklin) and one ink for bids (pen blue). Hierarchy comes from weight (400 to 900) and from rules: a 2px ink rule heads a ledger, and 1px pale-blue lines separate its rows. It rejects the category default of photo cards with a price pill on a grey grid.

The palette, type, focus and motion rules ship as one foundation in `src/styles/theme.css`, on Tailwind 4 and daisyUI 5. daisyUI's `light` and `dark` themes are customised in place, so the `data-theme` attribute and the Light, Dark and System preference (`auktiva-theme`) work as before. Pages that have not been redesigned yet pick the palette up through daisyUI's tokens. On the auction page each lot is a paper ticket with a lot marker and a bid ladder, updated live (see Paper ticket, Lot marker, Bid ladder and Live lots). The item page ticket and the TV view arrive in later changes.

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

- **Winning Green** (win, daisyUI `success`, on win-wash): Winning and Won stamps and success alerts. A winning current bid stays in the pen; the stamp beside it carries the standing. The one exception is the bid ladder's current row, which turns green when the viewer leads (see Bid ladder).
- **Outbid Amber** (outbid, daisyUI `warning`, on outbid-wash): Outbid and Draft stamps and warnings. An outbid current bid stays in the pen, except on the bid ladder's current row, which turns amber when the viewer is outbid.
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

**The Red Marker Rule.** Red marker is only for lot numbers, closing times, the brand mark's ring and the "Your listing" stamp. Never use it for decoration, emphasis, other badges or headings. The one documented exception is the hand-drawn red marker underline stroke under the landing hero's highlight (`.landing-hero-mark-stroke`, see Hero), the emphasis on the brand's single hero line. No other heading or highlight takes it.

**The Stamp Pad Rule.** Status colours mean one thing each: green is winning or won, amber is outbid or draft, navy is ended. A stamp's text and its 1.5px border share the status colour, and each stamp carries an icon or a label, so colour is never the only signal. Ended is navy, never red.

**The Danger Is Destructive Rule.** Danger red marks destructive actions only (Close auction, End bidding, Delete), plus invalid fields and their error text. It is never an accent and never a status.

**The Season Never Rewrites the Sheet Rule.** Under `data-season="christmas"` only the action colour (`--color-primary` and its content colour), the desk, the deep desk and the ruled line change, plus the sheet and hairline in dark mode. The action colour becomes cranberry (`season-action`). `--pen`, `--marker`, `--closed`, `--color-success`, `--color-warning` and `--color-error` keep their base values all year, so prices, closing times and stamps read the same in December. On paper, only the action colour changes (see Paper ticket); the paper and its inks stay as they are.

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

The hand-drawn forms are the red marker ring around the brand gavel and the lot number (an open, slightly overshooting circle with a round cap), the struck bid line on the ladder, the tilted lot numeral, and the ticket's notches and perforated tear-off edge. Paper tickets round to 3px, a touch sharper than the sheet.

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
- **Variants** (`variant` with a `label` from the caller's existing translation key): `draft` (outbid amber, dashed, eye-off icon), `mine` (Your listing, marker red on the sheet) and `role` (ink-2 on the sheet). No icon on `mine` and `role`, except the Left role stamp on dashboard auction cards, which carries a logout icon.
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

There are no blurred background shapes, gradients or washes on the desk.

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
  - **Tickets:** the ribbon top edge on card tickets (see Paper ticket) and the kraft gift tag in place of the lot marker's ring (see Lot marker).
- **Paper:** on paper the action colour is the light cranberry in both themes (see Paper ticket). The paper, its pen, marker and stamp colours never change in season.
- **Never:** a seasonal greeting, a wash over the sheets or the paper, recoloured prices or stamps, or a decoration that sits on content.

## Paper ticket

`Ticket`, `Ticket.Tear` and `TicketShadow` (`src/components/paper/`), styled by `src/styles/paper.css`, which `globals.css` imports after `theme.css`. A lot is a cream paper ticket on the desk: side notches at the tear line, a perforated bottom edge and a soft shadow that follows the cuts.

- **Paper:** `#f9f6ef` (`--paper`) in light, dark and season. The paper texture (`--paper-texture`, one data-URI SVG of four `feTurbulence` layers, tiled at 320px) lies over a radial edge tint (`--paper-edge`, `rgb(232 225 210 / 0.55)`, from 60% out to the corners) and the paper fill, with a 3px radius. The texture is decoded once and shared by every ticket, and it is plain CSS, so server and client render the same paper. Only `.paper` declares the background.
- **Dark ink scope:** `.paper` redeclares the theme tokens with `color-scheme: light`, so every utility inside it (`text-pen`, `text-ink-3`, stamps, buttons, alerts) reads dark ink on paper in both themes. Text selection on paper is pen with white text.

| Token on `.paper`                                              | Value                           |
| -------------------------------------------------------------- | ------------------------------- |
| `--color-base-100`, `--color-base-200`, `--color-base-300`     | `#f9f6ef`, `#f1ece2`, `#ece7dc` |
| `--color-base-content`, `--color-secondary`, `--color-neutral` | `#14213d`                       |
| `--pen`, `--pen-hover`, `--pen-wash`                           | `#1d3bb5`, `#19339e`, `#e9eefc` |
| `--color-info`, `--color-accent`                               | `#1d3bb5`, `#19339e`            |
| `--marker`                                                     | `#c41f36`                       |
| `--rule`, `--hair`                                             | `#c9dcf0`, ink at 12%           |
| `--color-success`, `--win-wash`                                | `#0a6b3b`, `#e4f4ea`            |
| `--color-warning`, `--outbid-wash`                             | `#a14d06`, `#fdf0dd`            |
| `--closed`, `--color-error`                                    | `#14213d`, `#b3192e`            |
| `--color-primary`, `--action-on-white`                         | `#1f3fbf`; `#a51d36` in season  |
| Every `-content` colour                                        | `#ffffff`                       |
| `--lift`, `--lift-hover`                                       | the light values                |

- **Card cut** (`cut="card"`, `.ticket--card`): a CSS mask. A row of holes 3.4px in radius every 11px runs along the bottom edge (`--ticket-perforation`). With `data-notched`, the mask adds side notches, circles of 9px radius on the left and right edges at `--tear-y`, composited with `intersect` (and the `-webkit-` form). The top edge (`.ticket--card::before`) is a dotted hairline 7px down and 10px in from each side, 1.2px dots every 9px in `--hair`; in season it becomes the ribbon.
- **Notch position** (`tearFromBottom`): a length sets `--tear-y: calc(100% - (length))`. On lot cards it is in rem: the stub below the tear has a fixed height, because the ladder always renders its header and three rows (`--ladder-height`, 8.625rem) above a one-line footer. The notches meet the tear at first paint with no measurement, and scale with the reader's text size. `"measure"` places them instead by measuring the centre of the child `.tear` with a `ResizeObserver`, for stubs whose height varies; until the first measurement the ticket has no notches rather than misplaced ones. Without `tearFromBottom` there are none.
- **Tear** (`Ticket.Tear`, `.tear`): the dotted perforation across the ticket between the notches: 4px high, 1.1px dots every 8px in ink at 28%, with `14px -9px 2px` margins so it runs into the notches. It is `aria-hidden`.
- **Flat cut** (`cut="flat"`, `.ticket--flat`): the paper, texture and dark ink without the mask, perforations, top edge, tear or shadow, for rows that sit flush in a list.
- **Shadow** (`TicketShadow`, `.ticket-shadow`): a wrapper on each ticket with two `drop-shadow` filters, so the shadow follows the notches and perforations: `0 1px 1px rgb(20 33 61 / 0.14)` and `0 8px 14px rgb(20 33 61 / 0.07)`. Dark (and the System preference before a `data-theme` is set): `0 1px 1px rgb(0 0 0 / 0.5)` and `0 10px 18px rgb(0 0 0 / 0.35)`. It wraps each card rather than the grid, so a bid writing on one card repaints only that card's filter, and the ticket fills its height. With a hovering pointer the wrapper lifts by `translateY(-3px) rotate(-0.25deg)` over 0.25s on the shared ease. `deferPaint` adds `.ticket-shadow--defer` (`content-visibility: auto`, `contain-intrinsic-size: auto 32rem`) for cards below the fold on large auctions.
- **New-bid glow** (`glowKey`, `.ticket-glow`): when `glowKey` changes, the ticket mounts an `aria-hidden` overlay with no pointer events that fills it beneath its content (`z-index: -1` inside the ticket's isolated stack). It is an inset box-shadow of pen at 10% whose opacity fades from 1 to 0 over 1.4s on the shared ease, and it unmounts when the fade ends. It animates only opacity and never sets a background, so the paper and its texture show through it. `src/styles/paper.test.ts` fails if a highlight rule or its keyframes declares `background`, `background-color` or `background-image`, if a ticket gets a background other than through `.paper`, or if a theme or season rule recolours the paper.
- **Reduced motion:** no hover lift, no shadow transition and no glow (it is not mounted, and `.ticket-glow` is hidden).
- **Season:** card tickets take the ribbon top edge: 4px at the very top, full width, top corners rounded 3px, a repeating -45deg stripe of cranberry (`--season-cranberry`, `#a51d36`) 7px, paper 5px, fir (`--season-fir`, `#2f7a59`) 7px and paper 5px, at 90% opacity. On paper, `--color-primary`, `--season-action-text` and `--action-on-white` take the light cranberry `#a51d36` with white labels in both themes, so a button or action-coloured link on paper is cranberry even in dark season. The ribbon variables are local to the decoration, so `christmas-tokens.test.ts` still holds.

### Named Rules

**The Paper Stays Paper Rule.** The paper is `#f9f6ef` with dark ink in every theme and season. Dark mode changes the desk and the shadow around a ticket, never the paper or its ink. A highlight lies over the paper, never in place of it.

**The Extend, Don't Fork Rule.** The item page ticket, the TV view and later surfaces add their own classes in their own files (for example `item-ticket.css`, `tv.css`) on these hooks, and raise a gap rather than edit `paper.css` or fork a component in `src/components/paper/`:

| Hook                                         | Kind      | Purpose                                    |
| -------------------------------------------- | --------- | ------------------------------------------ |
| `.paper`                                     | class     | Paper background and the dark ink scope    |
| `.ticket`, `.ticket--card`, `.ticket--flat`  | class     | The ticket, its cut                        |
| `[data-notched]`                             | attribute | Side notches on a card ticket              |
| `.tear`                                      | class     | The tear line the notches meet             |
| `.ticket-shadow`, `.ticket-shadow--defer`    | class     | Shadow wrapper and deferred paint          |
| `.ticket-glow`                               | class     | The new-bid overlay                        |
| `--paper`, `--paper-edge`, `--paper-texture` | property  | Paper fill, edge tint and texture          |
| `--tear-y`                                   | property  | Notch position from the top                |
| `--ladder-height`                            | property  | Height of the ladder (8.625rem)            |
| `--ticket-perforation`                       | property  | The bottom-edge perforation mask layer     |
| `--season-cranberry`, `--season-fir`         | property  | Ribbon colours, on `.paper` in season only |

## Lot marker

`LotMarker` (`src/components/paper/LotMarker.tsx`) takes `number`, `size` (`md` or `lg`), an optional `label` and the card's `index`. It is the lot number circled in red marker, one of the Red Marker Rule's uses.

- **Number:** `formatLotNumber` pads it to two digits ("07", "100"). 900 weight, -0.02em, tabular lining figures, rotated -6deg, in `--marker`. A lot without a number (a draft) renders no marker; its card shows the Draft stamp.
- **Ring:** the hand-drawn open ring of the brand mark, an SVG path with a 2.6 stroke and a round cap in `currentColor`.
- **Sizes:** `md` (default) 48 by 44px with a 17px number; `lg` 64 by 58px with a 22px number.
- **Accessible name:** visually hidden text, "Lot 07" (`common.lot.label`). The ring, the tag and the visible number are `aria-hidden`.
- **Christmas tag:** in season a kraft gift tag replaces the ring. It is a `#e8cd9b` card with paper fibres, tilted -5deg, with a printed double frame in `#9b2a33`, the label (`common.lot.tagLabel`, "LOT" in English and translated in every locale; `label` overrides it, for example "STEP" on the TV view), the number in 21px 900 `#4e1810`, a punch hole with a reinforcing ring and twine running off to the left. Its right end is cut three ways in turn, by `index % 3`: pinked (a zigzag), deckled (torn, through the `xk-deckle` displacement filter) and a perforated stub that repeats the number, turned 90deg. A soft brown drop shadow lifts the tag on card tickets; flat rows drop it.
- **Tag sizes:** 84 by 54px (`md`) and 108 by 70px (`lg`), starting 6px further left than the ring.
- **No shift at first paint:** CSS under `data-season="christmas"` reserves the tag box and hides the ring before hydration, so the number shows alone in the reserved box. The tag SVG mounts after hydration (`useSeason()` is `null` on the server) without moving layout, and `.lot--tagged` then hides the plain number in favour of the tag's own. Outside the season no tag, filter or ribbon markup exists.
- **Shared filters:** `PaperDefs`, mounted once in `_app.tsx`, holds the `xk-fibre` and `xk-deckle` filters in one hidden SVG (`.paper-defs`) for every tag on the page, and renders nothing outside the season.
- **Hooks:** `.lot`, `.lot--md`, `.lot--lg`, `.lot--tagged`, `.lot-ring`, `.lot-number`, and `.lot-tag` with its `.tag-*` parts.

## Bid ladder

`BidLadder`, `LadderHeader`, `LadderRow` and `useLadderWrite` (`src/components/paper/`). The last three bids on a lot, written down a ruled stub in pen, oldest first.

- **Header** (`LadderHeader`, `.ladder-head`): "Bidder" and "Bid (EUR)" with the auction's currency code, 11px 800 uppercase with 0.09em tracking, in ink at 70%, 2rem tall over a 2px ink rule.
- **Rows** (`LadderRow`, `.ladder-row`): exactly three, oldest at the top and the current bid at the bottom. Each is at least 2rem tall (the current and "Be the first" rows 2.625rem) over a 1px `--rule`, 14px, with the name on the left in ink at 80% (cut with an ellipsis) and the amount on the right, 600 in pen. The ladder is therefore always 8.625rem (`--ladder-height`), which keeps the ticket's notches in place.
- **Older rows** (`.ladder-row--old`): the amount in pen at 78% and the name in ink at 70%, struck through by a 1.5px line of pen at 60%, rotated -0.9deg.
- **Current row** (`.ladder-row--current`): the amount 22px 900 in pen with -0.02em tracking, and the name 600 in ink.
- **Viewer standing:** with a stake, the current amount turns success green when the viewer leads (`standing="leading"`, `.is-win`) and warning amber when they are outbid (`standing="outbid"`, `.is-outbid`). Without a `standing`, it is green when the current bid is the viewer's own. The stamp on the photo still carries the word, so colour is never the only signal.
- **Fewer than three bids:** the ladder pads from the top with a "Starting bid {amount}" row (ink at 70%, across the row), a blank ruled row (hidden from assistive technology) and an italic "Be the first" row with a dash (pen at 78%), as many as it needs, so every ticket keeps its height. A lot without bids shows all three.
- **Names:** the bidder's name, "Anonymous" when the identity is hidden, and "You" or "You (anonymous)" on the viewer's own bids.
- **Amounts:** `formatAuctionBidDisplay` (`src/lib/currency-display.ts`), so denominations and profile precision match the rest of the app, in tabular lining figures.
- **Semantics:** a `role="table"` with rows, column headers and cells. It is not a live region; announcements come from the auction toolbar (see Live lots).
- **Motion** (`useLadderWrite(lines)`, keyed by bid id): when a new bid becomes current, the previous current row is struck (`.is-striking`: the strike line scales from 0 to 1 from the left, 0.42s), then the new row is written in from the left (`.is-writing`: `clip-path` from `inset(0 100% 0 0)` to `inset(0)`, 0.5s), both on the shared ease. The hook holds each phase for `LADDER_STRIKE_MS` (420ms) and `LADDER_WRITE_MS` (500ms). The first bid on a lot is only written. Under reduced motion the ladder shows the result directly.
- **Hooks:** `.ladder`, `.ladder-head`, `.ladder-row` with `--old`, `--current`, `--empty` and `--first`, `.is-win`, `.is-outbid`, `.is-striking`, `.is-writing`, `.ladder-who`, `.ladder-who--span` and `.ladder-amount`. `LadderHeader`, `LadderRow` and `useLadderWrite` are exported so the item page can compose a full bid history from the same lines.

## Live lots

The auction page shows every lot as a ticket and keeps them current as bids arrive, so the room's state reads at a glance.

- **Grid tickets** (`ItemCard`): each lot is a `Ticket cut="card"` inside `TicketShadow`, notched with `tearFromBottom`. From the top: the lot marker (or the Draft stamp for a draft) beside a two-line 16px 800 title whose link covers the card as one click target, with a pen focus ring; a 16:10 photo, greyscale once ended, with the status stamp 12px from its corner (the first that applies of Draft, Won, Ended, Winning, Outbid, then Your listing in red marker); a two-line description; the tear; the ladder; and a footer with the bid count and the closing time in red marker. The edit control appears on hover and on focus within. The grid is one column, two from 768px and three from 1280px, with 20px gaps.
- **List rows** (`ItemListItem`): `cut="flat"` rows that keep the paper, texture and dark ink but drop the notches, perforations, ribbon and shadow, in one ruled column with hairline separators. Each row holds a 72px square photo, the marker and title, the footer facts, the current bid row only, and the edit control. Below 640px the facts wrap under the title.
- **A live bid:** the page subscribes to the auction's channel, and each `bid:new` merges into the page's data in place without a refetch (`applyBidNewEventToAuctionItems` in `src/lib/realtime/auction-bid-merge.ts`). The lot takes the new current bid, one more bid in its count, the time of the bid, an extended closing time after a late bid, and a new ladder line (keeping three). The ladder then strikes and writes, and the ticket glows. A repeated event, or one below the bid already shown, changes nothing.
- **Standing:** the viewer's own bid makes them lead; another named bidder over their stake marks them outbid. When a hidden bidder bids on a lot where the viewer has a stake, the standing cannot be known from the event, so the page refetches once, coalesced after 1 second. `bid:outbid` on the viewer's own channel marks the lot outbid at once.
- **Refresh** (`resolveAuctionPageRefresh` in `src/lib/realtime/fallback.ts`): while live, a 30-second safety refresh without focus revalidation, because item edits and admin actions publish nothing to the auction channel. While realtime is disabled, connecting or disconnected, the page polls every 5 seconds and revalidates on focus. A hidden tab does not poll.
- **Organiser tally** (owners and admins, in the auction header): four cells on a 2px ink top rule, Status in pen, Time left in red marker, Bids, and Items with bids ("3 of 12"), with 11px uppercase labels over 26px 900 tabular figures; 2 by 2 under 640px. It updates with each live bid.
- **Live indicator** (`LiveBidsIndicator`, a status line in the items toolbar): a green dot and "Live bids" when connected, a grey dot and "Connecting…" while connecting, and "Live bids paused · updating every few seconds" when realtime is on but not connected. Without realtime configured there is no indicator, and the page polls quietly.
- **Your bids** (`YourBidsTally`, in the items toolbar): "Your bids: 2 winning · 1 outbid", winning in success green and outbid in warning amber, each with its word, over running lots the viewer has bid on. It is hidden when they have no such bid, and its changes are announced politely at most once every 2 seconds.

## Item page

`src/pages/auctions/[id]/items/[itemId].tsx` keeps its own chrome (navbar, items sidebar from `lg`, one scrolling `<main>` at `h-[calc(100dvh-64px)]`) and lays its content out on normal sheets. Only the bidder's own panel is paper.

- **One DOM order:** back link, draft banner and title block (with `LotMarker size="lg"`, a kraft tag in season), gallery, bid panel, description, bid history, discussions. Below 1280px this is one column, so the bid panel comes straight after the photos on phones and the tab order is the reading order. From 1280px the grid is `minmax(0,1fr) 384px` with the bid panel in the right column; it is sticky (`top: 1rem`) only when the viewport is also at least 50rem tall, so Place bid is never cut off on a short laptop.
- **Gallery** (`ItemGallery`, `src/styles/item-history.css`): a 16:9 stage on `--color-base-200` with a 6px radius (`--radius-box`) and `object-fit: contain`; 44px round previous and next buttons that appear on hover and on focus within the gallery (always on touch screens); a counter pill ("2 of 5", `item.gallery.counter`) in white on ink at 68%; 64px thumbnails (72px from 768px) at 72% opacity, the current one with a 2px pen border. Arrow keys step while focus is inside. The empty state is a dashed stage with a short note.
- **Bid history** (`ItemBidHistory`): every bid, newest first (by time, then amount), composed from `LadderHeader` and `LadderRow` in a full layout (`.ladder--full`). Each row holds a 28px avatar initial on pen wash (a dashed ring for hidden bidders), the name ("You" or "Anonymous" where they apply) and the localised time inside the bidder cell, and the amount through `formatAuctionBidDisplay`; the amount column grows and wraps for long denomination amounts. The current row is 24px 900 in pen with the green Highest stamp (`StatusBadge status="winning"`), green in every season; older rows are struck. A new bid strikes and writes through `useLadderWrite`. Under a 34rem container the time wraps under the name and the current amount drops to 20px; under 14rem (large text on a phone) each row stacks the amount under the bidder, left-aligned.
- **Copy:** every label, date, amount and count comes from `item.json` and `useFormatters()`; there is no English fallback in the page.

## Bid ticket

`ItemBidTicket`, `BidStub`, `BidDeadline`, `TornStub`, `useTearOff` and `StickyBidBar` (`src/components/item/bid-ticket/`), styled by `src/styles/item-ticket.css`, which `globals.css` imports after `paper.css` and which imports `item-history.css`. It extends the paper hooks without editing them.

- **When it is paper:** only while the viewer can bid. The owner (cannot bid on their own item, End bidding), ended (bidding ended, the winner contact link for the winner or owner) and cannot-bid states use the same upper part on a normal sheet (`.bid-panel-sheet`, 24px padding).
- **Ticket:** `Ticket cut="card" tearFromBottom="measure"` inside `TicketShadow`, padded 1.5rem (1.25rem under 768px), without the hover lift. Above the tear: "Place a bid" 17px 800; a "Current bid" label (12px 800 uppercase, 0.09em) beside the pen Live stamp; the amount 34px 900 in pen with -0.03em tracking; the starting bid line; the green Winning stamp when the viewer leads; the deadline between two `--rule` lines (red-marker countdown, the localised end time, the anti-snipe note); the details `dl` (Currency, Minimum step, Total bids) on ruled rows; and the `LiveBidsIndicator` for the item channel. The notches follow the measured tear when the anonymous hint or an error changes the stub's height.
- **Stub (the form):** a header with "Nº 013" (`item.bid.serial`, the next bid's number, 900 in `--marker`) and "Lot 07 · Your bid" (11px 800 uppercase); the amount field with the currency unit and the "Min: …" label, or the denomination inputs and profile select; "Bid as anonymous" in per-bid auctions only; the inline error, tied to the field with `aria-describedby` and `aria-invalid` (the form is `noValidate`); and Place bid, `btn-primary` at lg size (cranberry on paper in season). Field and button grow with the reader's text size.
- **Phones (under 768px):** only the countdown line of the deadline shows above the form, and the details move below the ticket into a separate hairline sheet (`.bid-details--below`).
- **Tear-off** (`useTearOff`, Framer Motion, after the POST returns 201): the `bidPlaced` toast shows first and is announced through the toast live region. One ragged line (`createTornLine`: x 0 to 100 in steps of 2 to 5.5, y 1 to 8px) clips both the ticket (`ticketClipPath`) and a React copy of the stub in a body portal (`TornStub`, `.torn-stub`, fixed, `z-index: 45`, `inert`, `aria-hidden`, read-only inputs showing the typed amount and a "Bid placed" button, two drop shadows, perforated bottom). The ticket gives (`y: 0, 4, 0` over 0.42s, ease-out); the piece tips from its right corner (`transform-origin: 100% 0%`, `rotate 0 to 7deg` and `y 6px` over 0.22s, `[0.3, 0.7, 0.4, 1]`) and falls (`y 280px`, `x -60px`, `rotate 26deg`, fading out over 0.75s, `[0.55, 0, 0.9, 0.4]`). From submit until the piece has fallen, the ticket head and the bid history render from a held snapshot, so a bid arriving early through realtime cannot reflow the ticket under the torn piece. The snapshot is then released and the history writes the bid; the ragged edge follows the new layout, and the fresh stub slides out (`opacity 0 to 1`, `y -14px to 0`, spring 360/28) while the same ragged clip opens downward to the ticket bottom over 0.45s on `[0.16, 1, 0.3, 1]`, after which `clip-path` is cleared. The run takes about 1.7s; Place bid stays locked until it ends, and focus returns to the amount field without scrolling. A rejected bid never tears. Unmounting or switching items mid-run settles every animation, stops it and removes the copy.
- **Reduced motion:** no give, tear, fall, strike, write or slide; the bid lands at once and the toast still shows.
- **Sticky bid bar** (`StickyBidBar`, `.bid-bar`, under 768px): fixed full width at `bottom: calc(4rem + 1px + env(safe-area-inset-bottom))`, just above the tab bar, `z-index: 40`, on `--color-base-100` with a hairline top and `--lift-hover`. It shows "Current bid" (or "Current bid · you lead", with the amount in success green) and a primary "Bid {min}+" button that scrolls the stub into view and focuses the amount field. An `IntersectionObserver` (root `null`, threshold 0.4) hides it while most of the form is visible: `.is-away` slides it 120% down and fades it over 0.3s (no transition under reduced motion), and it is then `inert` and `aria-hidden`. It is suspended during the tear, and the page adds bottom padding so the last discussion control stays above it.
- **Hooks:** `.item-bid-ticket`, `.item-bid-aside`, `.bid-ticket`, `.bid-panel-sheet`, `.bid-panel-title`, `.bid-panel-label`, `.bid-panel-amount`, `.bid-deadline`, `.bid-details` (`--inside`, `--below`), `.bid-stub`, `.bid-stub-head`, `.bid-stub-serial`, `.bid-amount`, `.torn-stub`, `.torn-stub-paper`, `.bid-bar`, `.is-away`, and `--bid-ticket-pad`.

## TV view

`/auctions/[id]/tv` (`src/pages/auctions/[id]/tv.tsx`, components in `src/components/tv/`, styles in `src/styles/tv.css`, which `globals.css` imports after `paper.css`). The auction on a screen in the hall: the lots most recently bid on, the latest bid and the time left, legible from across a room.

- **Access:** any member of the auction, through the auction page's checks (`withAuth`, membership, the left check). A signed-out visitor goes to sign in and comes back to the TV view. A non-member who left the auction goes to the auction page's rejoin prompt; other non-members join a free or link auction as on the auction page, or go to the dashboard. Owners and admins get "Open TV view" in the auction header (a `btn btn-sm` with a desktop icon, a plain link in a new tab that says so to screen readers; icon only under 640px).
- **No chrome:** no top bar, tab bar or page canvas. The page (`.tv-page`) is the desk, fills the window (`100dvh`, no scroll) and follows `data-theme`. Its base size is `clamp(14px, 1.05vw, 30px)`, and the header and grid size in `vw` and `vh` with px floors, so it reads at 1280 by 720 and at 3840 by 2160.
- **Header** (`TvHeader`, `.tv-head`, a sheet with a hairline under it):
  - **Name:** the pen-wash gavel tile, then the auction name at 900 weight, `max(2.3vw, 24px)`, on one line with an ellipsis. The compact `LiveBidsIndicator` sits under it.
  - **Total bids so far** (`TotalBidsSoFar`, right aligned): the uppercase label "Total bids so far", the figure at 900 weight, `max(4.2vw, 36px)` in tabular figures, and the note "Sum of the current highest bids. Settled offline after the auction." The figure is `topBidTotals` (`tv-totals.ts`): the current top bid of every published lot with bids, summed per currency, formatted with `formatAuctionAmount` and the auction's currency profile for that code. Mixed currencies show one figure per currency on one line, largest first (`.is-mixed`, `max(3vw, 28px)`), and never a combined or converted total. A change counts up from the shown value with Framer Motion `animate()` over 1.1s on `[0.16, 1, 0.3, 1]`; screen readers get the final value only. With no bids it shows zero in the first lot's currency.
  - **The bar** (`.tv-bar`, on a 2px ink rule): "{count} bids" and "{n} of {m} lots have bids" over published lots, shown once the lots have loaded; "Bidding closes in {time}" with the time in red marker (`formatTvCountdown`: `2d 3h 14m`, `5h 7m`, then `12m 04s`), ticking every 15 seconds and every second in the last hour; "Bidding closed" in closed ink after the end; nothing without an end date. At the right, the latest bid: "Latest: Anna R. bid £60.00 on Lot 02", from the lot with the newest bid, with the member-view name, in a polite live region.
- **Grid** (`TvGrid`, `.tv-grid`): five columns by two rows filling the space under the header. `orderTvLots` (`tv-order.ts`) takes published lots only, those with bids newest bid first (ties by lot number), then those without bids in lot order, and keeps the first nine. The join ticket always follows the last lot, so the grid shows at most ten slots and leaves the rest empty. Under 900px it becomes two columns that scroll with the page, with 16:10 photos.
- **Tickets** (`TvTicket`): a card `Ticket` in `TicketShadow` with a measured tear. From the top: the lot marker and a two-line title, the photo filling the free height, the tear, the ladder without its header row, and a footer with "{n} bids" and the relative time of the last bid, refreshed every 15 seconds. A lot without bids shows the starting bid and "Be the first" and no count. The shadow does not lift on hover.
- **Join ticket** (`JoinTicket`): a pen phone icon, "Bid from your phone", the site's host large in pen (read after mount, so the server renders it empty), and "Open your invite link from the organizers, or ask a helper for one." It never shows an invite link or a code.
- **A new bid:** the view takes `bid:new` on the auction channel through `applyBidNewEventToAuctionItems`, refreshes on new lots, reconnects and channel changes, and polls every 5 seconds when realtime is off or disconnected (`resolveAuctionPageRefresh`; a hidden tab does not poll). The lot whose bid is the newest since the view opened (`sessionNewBidItemId`, so polling and realtime agree) moves to the first slot with a Framer Motion layout animation: it is lifted (z-index 5, scale 1.04 to 1, spring stiffness 170, damping 22) while the others settle (230, 28). Its ladder strikes and writes, the ticket glows, and it alone carries the static "New bid" stamp (pen on pen wash, rotated 4deg, top right of the photo, no entrance or pulse). A bid on a lot outside the nine brings it in at the front, and the oldest leaves.
- **Member view only:** names follow the shared bidder visibility rule as any member sees it ("Anonymous" when hidden), whoever is signed in on the screen. The TV maps every `isMine` line to the member view, so it never writes "You", and it shows no Winning, Outbid or other standing.
- **Controls** (`TvControls`, `.tv-controls`, bottom right): Full screen and Exit full screen through `requestFullscreen()` on the document (hidden where `document.fullscreenEnabled` is false), and Back to auction. `useIdle(3500)` sets `.is-idle` on the page after 3.5s without a mouse move, key or pointer press: the cursor hides and the controls fade to transparent over 0.4s and take no pointer events. They come back at once on input, and stay while one of them has keyboard focus (`:has(:focus-visible)`), so Tab never focuses an invisible control. Under 900px they are 44px tall. `useWakeLock()` holds a screen wake lock while the page is visible, takes it again when the page returns, and does nothing where the browser refuses.
- **Session and access:** a 401 shows a full-screen sheet over the view ("Signed out. Sign in again to keep this screen live") with a sign-in link back to the TV view, and stops polling. A 403 shows `AuctionAccessLost`. A network error keeps the last data.
- **Season:** `SeasonGarland` hangs under the header, placed at `--tv-head-h`, the header's height measured by a `ResizeObserver`. The header sits above it (z-index 31), and the grid takes 46px more top padding. Lot numbers are the kraft tags (`.tv-ticket .lot` keeps the tag at `max(4.4vw, 84px)` by `max(2.83vw, 54px)`) and the tickets have the ribbon edge. There is no gift scene and no snow.
- **Reduced motion** (`MotionConfig reducedMotion="user"`): tickets reorder without moving, the total changes at once, the ladder shows the result, and the controls do not fade.
- **Hooks:** `.tv-page` with `.is-idle` and `--tv-head-h`, `.tv-head`, `.tv-name`, `.tv-total` with `.tv-total-amounts`, `.is-mixed` and `.tv-total-note`, `.tv-bar`, `.tv-closing` (`.is-closed`) and `.tv-closing-time`, `.tv-latest`, `.tv-main`, `.tv-grid`, `.tv-slot`, `.tv-ticket` and its `-top`, `-title`, `-photo` and `-foot` parts, `.tv-stamp`, `.tv-ladder`, `.tv-join`, `.tv-controls` and `.tv-sheet`.

## Landing

The public landing page (`src/pages/index.tsx`; signed-in visitors are redirected to `/dashboard`) and the `/credits` page. `src/styles/landing.css` holds the navbar, hero, example ticket, footer and credits, and `src/styles/landing-sections.css` holds the sections; `globals.css` imports both, inside `@layer components`.

- **Order:** `Navbar`, then `Hero`, `FeatureGrid`, `UseCases`, `HowItWorks`, `WinnersList` and `CallToAction` in `<main>`, then `Footer`. The sections below the hero load through `next/dynamic` with server rendering on. The page wrapper pads the side safe areas.
- **Copy:** the hero title and highlight are pinned in every locale, and `src/i18n/landing-claims.test.ts` rejects claims that `PRODUCT.md` forbids (such as "free forever", "unlimited" or "raised") in the landing messages and the site descriptions. No figure, testimonial or organisation name appears.

### Section system

- **Screen** (`.landing-screen`): a full-width band on the desk with `clamp(72px, 9vw, 120px)` of block padding, 56px at 640px and narrower. `.landing-screen--sheet` turns it bond white, and neighbouring screens are divided by a hairline. Down the page: hero (desk), features (sheet, `#features`), use cases (desk), steps (sheet, `#how-it-works`), winners (desk) and the closing call (sheet), then the footer on the sheet.
- **Wrap** (`.landing-wrap`): at most 1280px with the `clamp(16px, 3vw, 32px)` gutter, the same wrap as `PageLayout`.
- **Heads** (`.landing-heading`): 900, `clamp(28px, 3.4vw, 40px)`, 1.08 leading, -0.03em, at most 20ch and balanced. This is the Page Title size, not the Headline step.
- **Lead** (`.landing-lead`): `clamp(17px, 1.4vw, 20px)`, 1.55 leading, ink at 78%, at most 54ch, 18px under the head.
- **Split** (`.landing-split`): a head column and a content column at 0.8fr and 1.2fr with a `clamp(32px, 5vw, 80px)` gap; `.landing-split--centre` centres them vertically. It stacks to one column under 1024px.
- **Sheet** (`.landing-sheet`): a hairline border, 6px radius, bond white and `shadow-lift`.
- **Inks:** each screen sets `--landing-ink-2` (ink at 78%) and `--landing-ink-3` (ink at 68%) for secondary text and labels.
- **No legacy styling:** no blurred shapes, decorative gradients, raw Tailwind palette colours or `framer-motion`.

### Navbar

`Navbar` (`.landing-nav`), on the landing and credits pages.

- **Bar:** fixed to the top, 72px, bond white with a hairline bottom border, `z-index: 50`. Its content (`.landing-nav-bar`) sits in the 1280px wrap, padded by the gutter or the side safe area, whichever is larger. The document's `scroll-padding-top` is 88px, so `#features` and `#how-it-works` land below the bar.
- **Brand** (`LandingBrand`, `.landing-brand`): the app's brand mark at its top bar size (see Navigation): a 21px 900 wordmark with -0.02em tracking beside a 36 by 34px box holding the red marker ring (2.4 stroke, round cap) around a 17px gavel at -12deg, which swings to -30deg over 0.3s on hover (not under reduced motion). It is at least 44px tall, links to `/`, and carries `BrandSprig` in season.
- **Links** (from 1024px, `.landing-nav-link`): Features, How it Works and Docs (external), each 40px tall with 12px side padding, a 6px radius, 14px 600 in ink at 78%, and a pen wash with pen text on hover over 180ms. Sign In (ghost) and Get Started (primary) end the bar.
- **Always shown:** the compact `LanguageSwitcher` and a 44px round ghost theme toggle with `aria-pressed` in dark mode. Until it mounts, a 44px placeholder holds its place.
- **Phone menu** (under 1024px): a 44px round ghost button with a 24px menu icon that becomes an x, `aria-expanded`, `aria-controls="landing-menu"` and the label "Open menu" or "Close menu" (`landing.nav.openMenu`, `closeMenu`). The menu (`.landing-menu`) is a fixed bond-white panel from 72px down to the bottom of the screen, padded by the gutter and the safe areas, that scrolls on its own while the page behind it is locked. It lists the three links as 56px rows of 22px 800 ink on ruled lines (pen on hover), then Sign In and Get Started as large buttons 10px apart, 24px below.
- **Menu focus:** opening the menu moves focus to its first link. Escape closes it and returns focus to the button. Following a link, moving focus out of the header or widening the window to 1024px also closes it.
- **Garland:** `SeasonGarland placement="landing"` mounts under the bar (see Seasonal layer).

### Hero

`Hero` (`.landing-hero`, with `.season-hero`): a desk section at least the screen tall (`100svh`), padded 72px at the top for the navbar (in season `calc(72px + 64px)`, or `calc(72px + 54px)` under 640px, to clear the garland) and `clamp(48px, 7vw, 96px)` at the bottom. Its grid (`.landing-hero-grid`) has a `clamp(40px, 5vw, 80px)` gap. From 1024px it has two columns at 1.1fr and 0.9fr, and the example ticket aligns to the end; under 1024px the ticket is centred below the copy. The ticket is at most 460px wide.

- **Badge** (`.landing-hero-badge`): the app version from `package.json` in a pill at least 30px tall, with a border of ink at 12%, bond white, 13px 600 in ink at 78%, after a 7px success-green dot.
- **Headline** (`.landing-hero-title`): `hero.title`, a line break and `hero.titleHighlight`, 22px below the badge. It is 900 at `clamp(2.125rem, 1.2rem + 3.4vw, 4rem)`, 1.02 leading and -0.035em tracking, balanced.
- **Highlight stroke** (`.landing-hero-mark`, `.landing-hero-mark-stroke`): a hand-drawn underline under the highlight, an `aria-hidden` SVG path 106% of the word's width (3% past each end) and 0.3em tall, set 0.16em below the highlight's box, stroked 4 in `--marker` with a round cap. It is the Red Marker Rule's one exception.
- **Lead** (`.landing-hero-lead`): `hero.description` at `clamp(17px, 1.4vw, 20px)`, 1.55 leading, ink at 78%, at most 54ch, 26px below the headline.
- **Actions** (`.landing-hero-actions`, 32px below, 12px apart): Start Free Auction (`btn-primary btn-lg`, to `/register`) and View on GitHub (`btn-lg`), each full width on phones. Below them a ghost "Show me a demo" button opens the demo video (`/pictures/auktiva-demo.mp4`, loaded on demand) in a `dialog`, which pauses it on close.
- **Entrance** (`.landing-hero-enter`): the copy column and the ticket rise 16px into place over 0.8s on the shared ease, the ticket 0.12s later. Under reduced motion they start in place.
- **Snow:** `PaperSnow` drifts inside the hero in season, and is not rendered under reduced motion.

### Example ticket

`HeroExampleTicket` (`.landing-hero-example`, `.hero-ticket`): a scripted lot that shows the live ladder without real data.

- **Structure:** `TicketShadow`, then an `article` `Ticket cut="card"` named "Example auction item" (`hero.example.ariaLabel`), padded 22px 24px 8px. From the top: `LotMarker size="lg"` with lot 12 beside the item name (`hero.example.itemName`, 20px 900, -0.015em) and "Example auction" (`hero.example.auctionLabel`, 13px, ink at 66%); the quilt photo at 16:9, running to the ticket's sides; `Ticket.Tear`; the ladder; and a footer at least 56px tall in 13px 600 ink at 66%. The footer holds the bid count, the closing time ("Closes in 2 days", through `Intl.RelativeTimeFormat`) in red marker with a clock, and the pause toggle.
- **Photo hover:** with a hovering pointer on the ticket, the photo zooms to 1.03 over 0.6s; not under reduced motion.
- **Ladder:** `LadderHeader` with EUR and three `LadderRow`s, larger than on the auction page: rows at least 2.375rem tall at 15px, and the current amount at 1.75rem. The stub's height therefore differs from `--ladder-height`, so the ticket places its notches with `tearFromBottom="measure"`.
- **Sample bids:** a fixed cycle of five bidders, "Anna R.", one anonymous bidder shown as "Anonymous" (`common.ladder.anonymous`), "Jonas W.", "Márta K." and "Peter H.", bidding from €150 in €15 steps. Amounts use `Intl.NumberFormat` for the locale in EUR without decimals.
- **First state:** the first three bids (Anna R. €150, Anonymous €165, Jonas W. €180 current) and a count of 11 bids. The sequence is deterministic, so the server renders this state.
- **Script:** every 3.2 s (`SAMPLE_BID_INTERVAL_MS`, 3200ms) the next sample bid becomes current through `useLadderWrite`: the old current row is struck (420ms), the new one is written in (500ms), and the count rises by one.
- **Pause:** a 44px round toggle with `aria-pressed` set while paused, named "Pause example" (`hero.example.pause`) and titled "Play example" (`hero.example.play`) while paused, stops and resumes the script (WCAG 2.2.2).
- **Stops when unseen:** the script also waits while the ticket is off screen (`IntersectionObserver`) or the tab is hidden (`visibilitychange`).
- **Reduced motion:** the script never starts, the toggle is not rendered, and the ticket keeps the first three bids. The reduced-motion hook's server snapshot is `true`, so the toggle mounts after hydration only when motion is allowed.
- **Season:** the lot marker becomes the kraft tag and the card takes the ribbon top edge (see Lot marker and Paper ticket).

### Features, use cases and steps

- **Features** (`FeatureGrid`, `.feature-list`): the six `landing.features` entries in a ruled list under a 2px ink rule, in two columns 40px apart (one at 640px and narrower). Each `.feature-row` has 22px block padding over a 1px `--rule`: a 40px pen-wash tile with an 8px radius and a 21px pen icon, then the title (`.feature-title`, 17px 800, -0.01em) and the description (`.feature-text`, 15px, ink at 78%).
- **Use cases** (`UseCases`, `.use-grid`): the head and lead side by side, wrapping when narrow (`.use-head`, 36px above the grid), then four sheets (`.use-card`) 20px apart: four across, two under 1024px and one at 640px and narrower. Each has a 3:2 photo (honey, balance bike, lace and lens, lazy-loaded, with translated alt text) on the deep desk, then the title (`.use-title`, 18px 900, -0.015em) and the description (15px, ink at 78%), padded 18px 20px 20px. With a hovering pointer the photo zooms to 1.03 over 0.6s; not under reduced motion.
- **Steps** (`HowItWorks`, `.step-sheet`): one sheet padded 26px 28px 10px (18px at the sides at 640px and narrower) with a perforated top: a dotted hairline 7px down and 10px in from each side, 1.2px dots every 9px, like a card ticket's top edge. The five steps (`ol`, `.step-row`) have 14px block padding on 1px `--rule` lines. Each is numbered by a `LotMarker` (`md`, `label` from `landing.howItWorks.stepLabel`: "STEP", "SCHRITT", "PASO", "LÉPÉS", "KROK"; `index` for the tag's cut), hidden from assistive technology because the ordered list numbers the steps, beside the title (`.step-title`, 17px 800) and the description (15px, ink at 78%).
- **Steps in season:** each lot marker becomes the kraft tag printed with the step label in place of "LOT", its right end cut by `index % 3`, and the dotted top becomes a 4px ribbon with 6px top corners: a repeating -45deg stripe of `--season-cranberry` 7px, sheet 5px, `--season-fir` 7px and sheet 5px, at 90% opacity (the ribbon colours are lighter in dark season).

### Winners list

`WinnersList` (desk, `.winners-split`): from 1024px the table sheet comes first at 1.2fr and the head second at 0.8fr. Stacked, the head comes first.

- **Copy:** "A winners list everyone can check" and a lead about results and settling up offline (`landing.winners.heading`, `lead`). Nothing says that money passes through Auktiva.
- **Export note** (`.winners-note`): "Results export as CSV or JSON" (`winners.exportNote`) in 15px 600 ink at 78% after a spreadsheet icon, 24px below the lead. It is text, not a control.
- **Table** (`.winners-sheet`, `.winners-table`): a sheet padded 22px 24px 14px (16px at the sides at 640px and narrower) holding a `table` captioned "Example" (`winners.caption`) in 11px 800 uppercase with 0.09em tracking. The Lot, Item, Winner and Winning bid heads use the same type in ink at 68% over a 2px ink rule. The six rows are 14px with tabular lining figures on 1px `--rule` lines.
- **Cells:** the lot (`.winners-lot`, two digits through `formatLotNumber`) is 900 in red marker; the item is the row header, from translated keys; the winner comes from the sample names, one of them "Anonymous"; and the winning bid (`.winners-bid`) is 800 in pen, right-aligned, in EUR. One lot has no bids (`.is-unsold`): "–" and "No bids" in italic ink at 68%. The Winner column is hidden at 640px and narrower. No organisation name appears.
- **No motion:** the section is static.

### Closing call

`CallToAction` (sheet, `.cta-stack`, 40px between its parts).

- **Band** (`.cta-band`): the action colour (`--color-primary`, cranberry in season) with its content colour, a 6px radius and `clamp(32px, 5vw, 64px)` padding. The head (at most 18ch) and an 18px description sit beside a large white button (`bg-white text-primary`, white border) whose label is `--action-on-white` (see Colors); on hover the white takes 10% of that ink. At 640px and narrower the band stacks and the button is full width.
- **Self-host** (`.selfhost`, 0.8fr and 1.2fr, stacked under 1024px): a 17px 900 title and 16px text with a documentation link, beside a terminal block (`.term`): an 8px radius, a hairline border, a `#0f1729` fill with `#e6ecfa` text and a `#8f9cc0` `$` prompt, and the install command in 14px monospace that wraps anywhere. Its small Copy button (`cta.copyCommand`) reads "Copied" (`cta.copied`) with a check for 2 seconds, and a polite `role="status"` region announces it. At 640px and narrower the button sits under the command.

### Footer and photo credits

- **Footer** (`Footer`, `.landing-footer`): bond white with a hairline top border, 56px over 28px block padding, 14px text. On phones the brand and `footer.description` (ink at 66%, at most 42ch) span the top; from 768px they take a 2fr column beside Resources (Documentation, GitHub, Changelog) and Legal (Privacy Policy, Terms of Service, Photo credits). Column heads (`.landing-footer-heading`) are 12px 800 uppercase with 0.09em tracking in ink at 66%. Links (`.landing-footer-link`) are at least 44px tall, 600 in ink, and on hover turn pen while a 1.5px underline draws in from the left over 0.25s.
- **Footer base** (`.landing-footer-base`): a hairline-topped line of 13px ink at 66% with "© {year} Auktiva. All rights reserved." and "Designed & Built by" with its link, underlined in ink at 12% (`currentColor` on hover) with 12px of block padding.
- **Credits page** (`src/pages/credits.tsx`, `.landing-credits`): the landing navbar and footer around a desk page padded `calc(72px + clamp(32px, 5vw, 64px))` at the top (`.season-hero` clears the garland in season). It has a pen back link to `/`, the title (`.landing-credits-title`, the Page Title size), a 17px intro, and one sheet (`.landing-credits-sheet`, at most 880px) listing each photo on ruled lines: a decorative 120px 3:2 thumbnail with a 3px radius, the photo title (17px 800), and a `dl` of Author, Licence (linked) and Source ("View on Wikimedia Commons") in 40px rows. Under 480px each entry and its facts stack. The `credits` strings ship in all five locales.
- **Photos** (`public/pictures/landing/`, listed in `src/components/landing/landing-photos.ts` and the folder's `README.md`): five Wikimedia Commons stand-ins as 960px WebP files. They are the quilt (the hero ticket; CC BY-SA 3.0), honey (CC BY 2.0), the balance bike (CC BY-SA 4.0), lace (CC BY-SA 2.0) and the lens (CC BY-SA 4.0). When the owner supplies real auction photos they replace these files, and `landing-photos.ts`, the README and the credits page shrink with them.

## Dashboard

`src/pages/dashboard.tsx`, styled by `src/styles/dashboard.css` (imported by `globals.css`, inside `@layer components`). The data, the `SortDropdown` sorting and the empty states are unchanged.

### Tally

`DashboardTally` (`.dash-tally`) with values from `buildDashboardTally({ bidStats, bidItems })` (`src/components/dashboard/dashboard-tally.ts`, unit-tested).

- **Placement:** a `dl` inside the `HeaderSheet`, under the welcome line, shown only once the user has placed a bid (`totalBids > 0`).
- **Cells:** Total bids, Total bid amount, Items bid on and Currently winning (the existing `dashboard.stats.*` labels), in columns at 1fr, 1.4fr, 1fr and 1fr on a 2px ink top rule, divided by 1px `--rule` lines and padded 12px 18px 0 (the first cell flush left).
- **Type:** terms are 11px 800 uppercase with 0.09em tracking in ink at 66%, hyphenated in the page language; values are 26px 900 with -0.02em tracking in tabular lining figures.
- **Amounts** (`.dash-tally-amounts`): one pen figure per currency, largest total first, 14px apart, wrapping only between currencies. Currently winning (`.dash-tally-win`) is in success green.
- **Phones** (under 640px): 2 by 2, with a rule between the rows, cells padded 10px 12px 4px, and values at 21px.
- **Meaning:** the values are today's. Currently winning counts ended items where the user leads, and the total sums every bid.

### Ledger rows

`LedgerRow` (in `src/components/dashboard/BidRow.tsx`, `.dash-row`) renders Your active bids (`BidRow`) and My listings (`ListingRow`) in `.dash-rows`: a grid of columns at least 19rem wide, 12px apart.

- **Row:** one link to the item on a small sheet (hairline border, 6px radius, `shadow-lift`), at least 80px tall and padded 12px 14px, in three columns: a 56px thumbnail (4px radius, desk fill, a 22px photo icon in ink at 66% when there is no picture); the item name (15px 800) and auction name (13px, ink at 66%), each cut with an ellipsis, over a meta line (12px 600, ink at 66%, tabular figures); and the amount (`.dash-row-amount`, 20px 900 pen, -0.02em, tabular lining figures, right-aligned). Focus is the shared 2px pen outline.
- **Ended** (`.dash-row--ended`): the thumbnail turns greyscale at 60% opacity; the text keeps full strength.
- **`BidRow`:** the xs stamp from `getBidStatus` (Winning, Outbid, Won or Lost) and the item's current bid.
- **`ListingRow`:** a Draft stamp for an unpublished item, otherwise an Ended stamp once ended and the bid count; the amount is the current bid, or the starting bid without one.
- **Amounts:** `formatDashboardAmount` calls `formatAuctionAmount` with the currency symbol, without decimals for whole amounts.

### Auction cards

`AuctionCard` (`src/components/auction/AuctionCard.tsx`, `.dash-card`) in `.dash-cards`: a grid of columns at least 20rem wide, 20px apart. The props are unchanged.

- **Card:** one link, to the auction or to its results once ended, on a sheet with a hairline border, 6px radius and `shadow-lift`.
- **Photo** (`.dash-card-photo`): 16:9 on the desk, or a 48px gavel in ink at 22% without one. The role stamp sits 12px from the top left and, once ended, the Ended stamp 12px from the top right. An ended card (`.dash-card--ended`) turns the photo greyscale at 70% opacity.
- **Body** (padded 18px 20px 0): the name (`.dash-card-title`, 18px 900, -0.015em) and the description with its HTML stripped (14px, ink at 66%), cut to two lines.
- **Footer** (`.dash-card-foot`, on a 1px `--rule` 14px below the body, padded 14px 20px 16px): 13px 600 ink at 66% with tabular figures. It holds the item and member counts with icons (their words are visually hidden), then, right-aligned, "Ends {date}" with a clock in red marker, or "Ended {date}" in closed navy.

### Hover and reuse

- **Hover:** with a hovering pointer and motion allowed, rows and cards rise 2px and take `shadow-lift-hover` over 0.25s on the shared ease, and a card's photo zooms to 1.03 over 0.6s.
- **`StatsCard`:** the dashboard no longer uses it; the history and results pages still do.
