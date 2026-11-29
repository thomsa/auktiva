# Spec Delta

## Purpose

Defines when Auktiva's Christmas layer is active, what it may decorate or
recolour, and what it must never change, so the hall can be dressed for the
season without altering how bids, deadlines or standings read.

## ADDED Requirements

### Requirement: Season window

The Christmas layer SHALL be active from 20 November to 6 January inclusive,
by the visitor's local date, and inactive on every other date. The decision
SHALL be applied before first paint.

#### Scenario: First day

- **WHEN** a visitor loads any page on 20 November in their local time
- **THEN** the Christmas layer is active on first paint

#### Scenario: Day after the window

- **WHEN** a visitor loads any page on 7 January in their local time
- **THEN** no Christmas decoration or seasonal colour is present

#### Scenario: Window spans the new year

- **WHEN** a visitor loads any page on 31 December or on 6 January
- **THEN** the Christmas layer is active

### Requirement: Season override for testing

A browser-local override SHALL force the layer on or off regardless of date,
so the layer can be tested at any time of year. Without an override the date
window SHALL decide.

#### Scenario: Forced on in summer

- **GIVEN** the browser-local season override is set to on
- **WHEN** the page loads on 15 June
- **THEN** the Christmas layer is active

#### Scenario: Forced off in December

- **GIVEN** the browser-local season override is set to off
- **WHEN** the page loads on 10 December
- **THEN** the Christmas layer is inactive

### Requirement: Season never rewrites the sheet

While the layer is active, the bid ink, red marker, status stamp colours and
danger colour SHALL keep their year-round values in both themes. Only the
desk tint, the ruled-line tint, the action colour (including its text tone,
which in dark mode is the lighter cranberry `#f06b82` so action-coloured text
stays readable) and, in dark mode, the sheet and hairline tints MAY change.

#### Scenario: Prices and stamps in season

- **GIVEN** the Christmas layer is active
- **WHEN** a page shows a price, a closing time and a Winning stamp
- **THEN** the price is ballpoint blue, the closing time is red marker and the stamp is green, exactly as outside the season

#### Scenario: Action colour in season

- **GIVEN** the Christmas layer is active
- **WHEN** a primary button renders
- **THEN** its fill is cranberry and its label meets 4.5:1 contrast in light and dark themes

### Requirement: Seasonal decoration set

While active, the layer SHALL show a fairy-light garland with bulbs hanging
from a twisted wire under the top bar, holly on page header sheets, a sprig on
the brand mark, a wrapped-gift scene in the auction page sidebar on screens
1024px and wider, and paper snow on the landing hero only. It SHALL NOT show
a seasonal greeting.

#### Scenario: Auction page on desktop

- **GIVEN** the Christmas layer is active and the screen is 1280px wide
- **WHEN** a member opens an auction page
- **THEN** the garland hangs under the top bar, holly sits on the header sheet, the brand mark has a sprig and the sidebar shows the wrapped-gift scene

#### Scenario: Auction page on a phone

- **GIVEN** the Christmas layer is active and the screen is 375px wide
- **WHEN** a member opens an auction page
- **THEN** the garland and header holly show, and the wrapped-gift scene does not

#### Scenario: No greeting

- **GIVEN** the Christmas layer is active
- **WHEN** any page renders
- **THEN** no seasonal greeting text appears anywhere on the page

### Requirement: Decorations never obstruct content

Seasonal decorations SHALL be hidden from assistive technology, SHALL NOT
receive pointer events, and SHALL NOT move layout, except for the documented
top padding that leaves room for the garland (64px, or 54px under 640px) and
the wrapped-gift scene, which sits at the end of the desktop auction
sidebar's flow and may extend that sidebar without shifting any content above
it.

#### Scenario: Clicking through the garland

- **GIVEN** the Christmas layer is active
- **WHEN** a user clicks a link that sits under a garland bulb
- **THEN** the link activates

#### Scenario: Screen reader

- **GIVEN** the Christmas layer is active
- **WHEN** a screen reader reads the dashboard
- **THEN** it announces no decoration

#### Scenario: Garland scrolls with the page

- **GIVEN** the Christmas layer is active
- **WHEN** a user scrolls down an item page
- **THEN** the garland scrolls away with the content and never stays over it

### Requirement: Seasonal motion respects reduced motion

With reduced motion requested, the garland bulbs SHALL hold still and the
landing snow SHALL not render; the rest of the decoration stays.

#### Scenario: Reduced motion in season

- **GIVEN** the Christmas layer is active and reduced motion is requested
- **WHEN** the landing page renders
- **THEN** the garland shows with steady bulbs and no snow falls

### Requirement: Outside the season nothing remains

When the layer is inactive, no seasonal element SHALL be present in the
document and no seasonal colour SHALL apply.

#### Scenario: Inactive layer

- **GIVEN** the Christmas layer is inactive
- **WHEN** the auction page renders
- **THEN** the document contains no garland, holly, sprig, gift scene or snow element, and primary buttons are ballpoint blue
