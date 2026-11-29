# Spec Delta

## Purpose

Defines the colour, typography, status-stamp and motion rules that every
Auktiva surface follows in its light and dark themes, so bid amounts,
deadlines and standings read the same way everywhere.

## ADDED Requirements

### Requirement: Bid-sheet themes follow the theme preference

The app SHALL render the bid-sheet light theme or dark theme according to the
user's existing Light, Dark or System preference, applied before first paint.
The light theme SHALL use a pale blue desk, white sheets and ink navy text.

#### Scenario: Light preference

- **GIVEN** a user whose theme preference is Light
- **WHEN** they open the dashboard
- **THEN** the page background is the pale blue desk, containers are white sheets and body text is ink navy

#### Scenario: System preference follows the operating system

- **GIVEN** a user whose theme preference is System and whose operating system is in dark mode
- **WHEN** they open any signed-in page
- **THEN** the page renders the bid-sheet dark theme with no flash of the light theme

#### Scenario: Existing preference is kept

- **GIVEN** a user who chose Dark before this change shipped
- **WHEN** they load the app after the change
- **THEN** the page renders the bid-sheet dark theme without the user choosing again

### Requirement: Bid ink is separate from the action colour

Every bid amount and price SHALL use the bid ink (ballpoint blue), and every
primary action SHALL use the action colour. Outside the Christmas season the
two SHALL be the same blue; a season MAY recolour actions without recolouring
any amount.

#### Scenario: Amount and button outside the season

- **GIVEN** the Christmas season is off
- **WHEN** a page shows a price next to a primary button
- **THEN** the price text and the button fill are both ballpoint blue

#### Scenario: Amount and button in the season

- **GIVEN** the Christmas season is on
- **WHEN** a page shows a price next to a primary button
- **THEN** the button fill is cranberry and the price text stays ballpoint blue

### Requirement: Red marker is reserved

The red marker colour SHALL appear only on lot numbers, closing times, the
brand mark's ring and the "Your listing" stamp. It SHALL NOT be used for
headings, other badges, emphasis or decoration.

#### Scenario: Brand mark

- **WHEN** any signed-in page renders its top bar
- **THEN** the brand gavel sits inside a red marker ring and no other top bar element uses the marker colour

### Requirement: Status is shown as stamps

Bid and item standings SHALL be shown as stamps whose text and border share
one status colour, with an icon or label so colour is never the only signal:
Winning and Won in green, Outbid in amber, Ended in navy, and Lost in muted
ink with a dashed border.

#### Scenario: Ended is not red

- **WHEN** a page shows an item or auction whose bidding has ended
- **THEN** its Ended stamp is navy with a navy border and does not use the error or marker colour

#### Scenario: Outbid stamp

- **WHEN** a bidder's history lists an item where they were outbid
- **THEN** the item shows an amber Outbid stamp with its icon and translated label

### Requirement: Danger colour is for destructive actions only

The danger colour SHALL mark only destructive actions, invalid fields and
their error text. It SHALL NOT express a status or an accent.

#### Scenario: Invalid field

- **WHEN** a form field fails validation
- **THEN** its border and error text use the danger colour and the error text includes an icon

### Requirement: Libre Franklin with tabular figures

All interface text SHALL render in Libre Franklin, served from the app's own
origin, with glyph coverage for all five shipped locales. Amounts, counts and
tallies SHALL use tabular lining figures.

#### Scenario: Font is served by the app

- **WHEN** a page loads in a browser that blocks third-party requests
- **THEN** text renders in Libre Franklin and no font request leaves the app's origin

#### Scenario: Extended Latin glyphs

- **GIVEN** the locale is Hungarian or Polish
- **WHEN** a page shows text containing ő, ű, ł, ą or ż
- **THEN** those glyphs render in Libre Franklin rather than a fallback face

#### Scenario: Figures line up

- **WHEN** a list shows several amounts stacked vertically
- **THEN** their digits are equal width and align in columns

### Requirement: Readable contrast in both themes

Text and essential interface colours in both themes SHALL meet WCAG 2.2 AA
contrast against the surface they sit on: 4.5:1 for body text and 3:1 for
large text, icons and control borders.

#### Scenario: Primary button text

- **WHEN** a primary button renders in either theme, in or out of season
- **THEN** its label meets 4.5:1 contrast against its fill

#### Scenario: Status stamps in dark mode

- **GIVEN** the dark theme
- **WHEN** Winning, Outbid and Ended stamps render on a sheet
- **THEN** each stamp's text meets 4.5:1 contrast against its background

### Requirement: Visible keyboard focus

Every interactive element SHALL show a visible focus indicator in the bid ink
when reached by keyboard, in both themes.

#### Scenario: Tabbing through the top bar

- **WHEN** a keyboard user tabs through the top bar
- **THEN** each link and button shows a pen-blue focus outline offset from its edge

### Requirement: Reduced motion is respected

When the user's system requests reduced motion, decorative and transitional
animation SHALL be removed while the resulting state stays visible.

#### Scenario: Reduced motion

- **GIVEN** the operating system requests reduced motion
- **WHEN** a page that normally animates (a hover lift, a toast entrance or a twinkling light) renders
- **THEN** the element appears in its final state without animating
