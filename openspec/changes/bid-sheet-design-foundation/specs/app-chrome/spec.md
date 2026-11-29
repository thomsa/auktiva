# Spec Delta

## Purpose

Defines the top bar, phone tab bar, page canvas and page header sheet shared
by Auktiva's signed-in pages, so navigation looks and behaves the same on
every page and screen size.

## ADDED Requirements

### Requirement: Top bar

Signed-in pages SHALL show a sticky white top bar, 64px tall, with a hairline
bottom border. It SHALL hold the brand mark linking to the dashboard, the
navigation links on screens 768px and wider, the notification bell with its
unread count, the theme toggle and the user menu.

#### Scenario: Desktop top bar

- **GIVEN** a signed-in user on a screen at least 768px wide
- **WHEN** they open the dashboard
- **THEN** the top bar shows the brand mark, Dashboard, My listings and My bids links, the bell, the theme toggle and the user menu
- **AND** an auction admin also sees the Admin panel link

#### Scenario: Unread count

- **GIVEN** a user with three unread notifications
- **WHEN** any signed-in page renders
- **THEN** the bell shows a count of 3 that is announced to screen readers with the bell's label

### Requirement: Current page is marked

The navigation link or tab for the current section SHALL be marked as current,
both visually (ink text with a pen-blue bar in the top bar, pen-blue icon and
label in the tab bar) and with `aria-current="page"`.

#### Scenario: Auction pages belong to the dashboard section

- **WHEN** a user is on an auction page or an item page
- **THEN** the Dashboard link and the Dashboard tab are marked as current

### Requirement: Phone tab bar

On screens narrower than 768px, signed-in pages SHALL show a white tab bar
fixed to the bottom, with Dashboard, My listings, My bids and Profile tabs,
each a 22px icon over a translated label. It SHALL respect the device's
bottom safe area, and page content SHALL never be hidden behind it.

#### Scenario: Last row stays reachable

- **GIVEN** a phone 375px wide
- **WHEN** the user scrolls to the bottom of a long dashboard
- **THEN** the last row of content sits fully above the tab bar and can be tapped

#### Scenario: Notch phone

- **GIVEN** a phone with a home-indicator safe area
- **WHEN** the tab bar renders
- **THEN** its tabs sit above the safe area inset

### Requirement: Flat desk canvas

Signed-in pages SHALL render on the flat pale desk background of the active
theme, inside a centred wrap at most 1280px wide with a responsive side
gutter, without blurred decorative background shapes.

#### Scenario: Wide screen

- **GIVEN** a screen 1600px wide
- **WHEN** the dashboard renders
- **THEN** page content is centred within 1280px and the desk shows no blurred coloured shapes

### Requirement: Page header sheet

The dashboard, auction, My bids, My listings and auction admin pages SHALL
open with a header sheet: a white sheet with a hairline border and soft lift
that holds the page title and its header content.

#### Scenario: Auction page header

- **WHEN** a member opens an auction page
- **THEN** the auction name and its overview sit inside a header sheet at the top of the page

### Requirement: Navigation is unchanged

The redesigned chrome SHALL keep every existing destination, label,
permission rule and notification behaviour of the current top bar, user menu
and tab bar.

#### Scenario: Non-admin

- **GIVEN** a user who is not an admin of any auction
- **WHEN** they open the user menu
- **THEN** it lists the same entries as before the change and no Admin panel entry
