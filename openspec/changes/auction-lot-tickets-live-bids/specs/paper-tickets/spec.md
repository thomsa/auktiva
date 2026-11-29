# Spec Delta

## Purpose

Defines the paper ticket that lots are shown on, the lot number marker and
the ruled list of recent bids, so a lot reads the same way in every theme and
season.

## ADDED Requirements

### Requirement: Paper is one colour in every theme

A paper ticket SHALL use the same off-white paper with a faint texture in
light and dark themes, and everything printed on it SHALL use dark ink, so
its text, amounts, stamps and buttons read as on a light page.

#### Scenario: Dark theme

- **GIVEN** the dark theme
- **WHEN** an auction page shows its lots
- **THEN** each lot ticket is off-white paper with dark text, pen-blue amounts and readable stamps

#### Scenario: Readable on paper

- **WHEN** a ticket shows body text, the current bid, a Winning, Outbid or Ended stamp, or a primary button, in either theme
- **THEN** each meets 4.5:1 contrast against the paper

### Requirement: Ticket cuts

A lot ticket in the grid SHALL show a perforated tear line above its bid
lines, with a semicircular notch cut into each side at that line, and a
stamp-perforated bottom edge. Its shadow SHALL follow the cut edges. The cuts
SHALL line up with the tear line on first paint.

#### Scenario: Notches meet the tear line

- **WHEN** an auction page first renders its lot grid, at any width and text size
- **THEN** each ticket's side notches sit on its tear line without moving after load

#### Scenario: Shadow follows the cuts

- **WHEN** a ticket renders on the desk
- **THEN** its shadow traces the notches and the perforated bottom edge rather than a rectangle

### Requirement: New-bid highlight keeps the paper

When a lot takes a new bid, its ticket SHALL show a brief soft glow over the
paper. The glow SHALL NOT replace or hide the paper's colour or texture, and
SHALL not show under reduced motion.

#### Scenario: Highlight over paper

- **WHEN** a new bid lands on a lot while its ticket is visible
- **THEN** a pen-tinted glow fades over the ticket and the off-white paper and its texture stay visible throughout

#### Scenario: Highlight under reduced motion

- **GIVEN** the operating system requests reduced motion
- **WHEN** a new bid lands on a lot
- **THEN** the ticket updates without a glow

### Requirement: Lot number marker

Every published lot SHALL show its lot number in red marker inside a
hand-drawn ring, and the number SHALL be exposed to assistive technology as
"Lot" followed by the number. Lots SHALL be numbered from 1 in the order
they were first published in the auction, the same for every member. Drafts
SHALL show no lot number.

#### Scenario: Same number for everyone

- **GIVEN** an auction with three published items and the owner's unpublished draft
- **WHEN** the owner and a bidder open the auction page
- **THEN** both see the published items numbered 01, 02 and 03 in publication order and the draft shows a Draft stamp with no number

#### Scenario: Screen reader

- **WHEN** a screen reader reaches a lot ticket's marker
- **THEN** it announces "Lot" and the number in the current locale, and nothing for the drawn ring

### Requirement: Recent bids on ruled lines

A lot ticket SHALL show up to its three most recent bids on ruled lines,
oldest at the top. The current bid SHALL be in bold bid ink with its
currency, and older bids SHALL be struck through. A lot with fewer than three
bids SHALL keep three ruled lines, showing its starting bid and a "Be the
first" line when it has no bids.

#### Scenario: Lot with many bids

- **GIVEN** a lot with five bids
- **WHEN** its ticket renders
- **THEN** it shows the three most recent bids, the two older ones struck through and the current one in bold pen

#### Scenario: Lot without bids

- **GIVEN** a published lot with no bids
- **WHEN** its ticket renders
- **THEN** it shows its starting bid, a blank ruled line and "Be the first", at the same height as a ticket with bids

#### Scenario: Viewer's own bid

- **GIVEN** the viewer placed the current bid on a lot
- **WHEN** its ticket renders
- **THEN** the current line names the bidder as "You" and its amount is in winning green

### Requirement: Writing a new bid

When a new bid arrives for a visible ticket, the previous current bid SHALL
be struck through with a pen stroke and the new bid written in as the new
current line. Under reduced motion the ticket SHALL show the result without
the stroke or writing motion.

#### Scenario: Live bid on a ticket

- **WHEN** another member bids on a lot whose ticket is on screen
- **THEN** the previous current bid is struck through, the new bid is written in as the bold current line and the oldest line drops off

#### Scenario: Reduced motion

- **GIVEN** the operating system requests reduced motion
- **WHEN** a new bid arrives for a ticket on screen
- **THEN** the ticket shows the new current bid and the struck previous bid without animating

### Requirement: List view keeps the paper without cuts

In the list view, each lot SHALL render as a flat paper row with its photo,
lot number, title, facts and current bid, without notches, perforations or a
ticket shadow.

#### Scenario: Switching to list view

- **WHEN** a member switches the auction page to the list view
- **THEN** lots appear as flush paper rows with only their current bid, and switching back shows cut tickets again
