# Spec Delta

## Purpose

Defines what the public landing page shows and the copy rules it must keep,
so every claim it makes is true and every locale says the same thing.

## ADDED Requirements

### Requirement: Hero headline is kept

The landing hero SHALL keep its existing headline and highlight text in every
locale ("Free Auction Platform" / "Simple and Social" in English).

#### Scenario: English hero

- **WHEN** a visitor opens the landing page in English
- **THEN** the hero headline reads "Free Auction Platform" with "Simple and Social" highlighted

#### Scenario: Other locales

- **WHEN** a visitor opens the landing page in German, Spanish, Hungarian or Polish
- **THEN** the hero headline and highlight are the same translations as before this change

### Requirement: Claims follow the product rules

The landing page and its search metadata SHALL NOT promise that Auktiva is
free forever, has no limits, is unlimited or will never charge fees. They
SHALL NOT show invented figures, ratings or donation totals, SHALL NOT imply
that Auktiva collects or moves money, and SHALL NOT use the words "bid
sheet". The only usage figure the page may state is "450+ auctions".

#### Scenario: No forbidden claims

- **WHEN** the landing page renders in any locale
- **THEN** no text on the page says free forever, no limits, unlimited or no fees ever, and no invented money total or rating appears

#### Scenario: Search metadata

- **WHEN** a crawler reads the landing page's description and structured data
- **THEN** they contain no "no limits", "unlimited" or "no fees ever" claim and no aggregate rating

#### Scenario: Settlement wording

- **WHEN** the landing page describes results
- **THEN** it says winners settle offline and nothing suggests payment through Auktiva

### Requirement: Live example ticket

The hero SHALL show an example auction item as a paper ticket with its lot
number, photo and recent bids, labelled as an example. A new sample bid
SHALL be written onto it at intervals. The visitor SHALL be able to pause it,
and it SHALL not animate under reduced motion. Bidder names in the example
SHALL follow the member view, including an anonymous bid.

#### Scenario: Watching the example

- **WHEN** a visitor views the hero on a desktop screen
- **THEN** a new sample bid is written onto the example ticket every few seconds, striking the previous bid

#### Scenario: Pausing

- **WHEN** the visitor presses the example's pause control
- **THEN** no further bids are written until they press play

#### Scenario: Reduced motion

- **GIVEN** the operating system requests reduced motion
- **WHEN** the landing page renders
- **THEN** the example ticket shows a still set of bids and no snow falls

### Requirement: Winners list section

The landing page SHALL include a section that shows an example winners list
with lot numbers, items, winners and winning bids, including a lot with no
bids. The section SHALL be labelled as an example, name no organization, and
explain that results are exported and settled offline.

#### Scenario: Winners section

- **WHEN** a visitor scrolls to the winners section
- **THEN** they see a table captioned as an example, with one row reading "No bids", and text saying results export as CSV or JSON and are settled offline

#### Scenario: Narrow screen

- **GIVEN** a 375px wide screen
- **WHEN** the winners table renders
- **THEN** it fits without horizontal scrolling and still shows each lot, item and winning bid

### Requirement: Steps match their count

The how-it-works section SHALL describe the number of steps it renders. Each
step SHALL be numbered with a lot-style marker labelled as a step.

#### Scenario: Five steps

- **WHEN** the how-it-works section renders in any locale
- **THEN** its description says five steps and five numbered steps are shown

#### Scenario: Steps in season

- **GIVEN** the Christmas layer is active
- **WHEN** the how-it-works section renders
- **THEN** each step number is a gift tag with the translated step label

### Requirement: Landing navigation and footer

The landing navbar SHALL show the brand mark, section links, sign-in and get
started actions, the language switcher and the theme toggle. On phones these
SHALL be reachable through a menu button that reports whether it is open. The
footer SHALL list resources and legal links and the existing credit line.

#### Scenario: Phone menu

- **GIVEN** a 375px wide screen
- **WHEN** a visitor opens the menu with the keyboard
- **THEN** the button reports that it is expanded, focus moves into the menu, and Escape closes it and returns focus to the button

#### Scenario: Footer

- **WHEN** the footer renders
- **THEN** it shows documentation, GitHub, changelog, privacy and terms links and the "Designed and built by" line
