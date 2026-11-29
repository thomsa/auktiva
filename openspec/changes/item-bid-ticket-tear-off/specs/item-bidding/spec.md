# Spec Delta

## Purpose

Defines how a member bids from an item page: where the bid form sits on
every screen, how an accepted bid is confirmed, and how the page reads in
every locale and season.

## ADDED Requirements

### Requirement: Bid ticket

When the viewer can bid on an item, the item page SHALL show a paper bid
ticket. Above a perforated tear line it SHALL show the current bid, the
viewer's standing, the deadline and the item's bid details. Below the line,
the stub SHALL be the bid form. The stub SHALL show the next bid's serial
number, the lot number with "Your bid", the amount field with its minimum,
the anonymous option where the auction allows it, and the Place bid button.
The rest of the item page SHALL stay on normal sheets.

#### Scenario: Bidder opens an item

- **GIVEN** a member who may bid on lot 7, which has 12 bids
- **WHEN** they open its item page
- **THEN** the bid panel is a paper ticket whose stub reads "Nº 013" and "Lot 07 · Your bid", above an amount field showing the minimum next bid

#### Scenario: Owner opens their item

- **WHEN** the item's owner opens its item page
- **THEN** the bid panel is a normal sheet that says they cannot bid on their own item and offers ending bidding, with no stub

#### Scenario: Anonymous option

- **GIVEN** an auction where bidders choose anonymity per bid
- **WHEN** a member views the stub
- **THEN** it offers the anonymous option, and in other auctions it does not

### Requirement: Tear-off confirmation

When a bid is accepted, the stub SHALL tear off along one ragged line shared
by the ticket and the torn piece. The torn piece SHALL show the amount that
was bid and a "Bid placed" button, then tip from its right corner and fall.
The bid SHALL then be written onto the bid history, and a fresh stub SHALL
slide out with the next serial number and the new minimum. A confirmation
SHALL be announced to assistive technology. A rejected bid SHALL NOT tear
the stub.

#### Scenario: Accepted bid

- **GIVEN** the current bid is 420 EUR with a 10 EUR step
- **WHEN** a member bids 440 EUR and the bid is accepted
- **THEN** the stub tears off showing 440 and "Bid placed", the history gains 440 as its highest line, and a fresh stub shows the next serial and a minimum of 450

#### Scenario: Rejected bid

- **WHEN** a member submits an amount below the minimum
- **THEN** the stub stays in place and the error is shown next to the amount field

#### Scenario: Confirmation is announced

- **GIVEN** a screen reader is running
- **WHEN** a bid is accepted
- **THEN** a status message announces that the bid was placed

#### Scenario: No double submit

- **WHEN** a member presses Place bid again while the tear-off is running
- **THEN** no second bid is sent

### Requirement: Reduced motion bids

Under reduced motion, an accepted bid SHALL update the ticket and the bid
history without the tear, fall, write or slide motion, and SHALL still show
and announce the confirmation.

#### Scenario: Reduced motion

- **GIVEN** the operating system requests reduced motion
- **WHEN** a bid is accepted
- **THEN** the new current bid, serial and minimum appear at once, the history shows the bid, and the confirmation message appears

### Requirement: Phone order and sticky bid bar

On screens narrower than the two-column layout, the item page SHALL show
the title and photos first, then the bid panel with a compact deadline above
the form, then the description, bid history and discussions, in the same
order for keyboard and screen-reader users. On phones, while the bid form
is mostly off screen, a bid bar SHALL sit above the tab bar. It SHALL show
the current bid and a button that brings the amount field into view and
focuses it.

#### Scenario: Phone order

- **GIVEN** a 375px wide screen
- **WHEN** a bidder opens an item page
- **THEN** the bid ticket comes directly after the photos, and the deadline shows above the amount field

#### Scenario: Bid bar while scrolled away

- **GIVEN** a 375px wide screen
- **WHEN** the bidder scrolls down to the discussions
- **THEN** a bid bar above the tab bar shows the current bid and a "Bid" button with the minimum, and pressing it scrolls to the amount field and focuses it

#### Scenario: Bar hides with the form in view

- **GIVEN** a 375px wide screen
- **WHEN** most of the bid form is visible
- **THEN** the bid bar is hidden and cannot be reached by keyboard

#### Scenario: Last content stays reachable

- **GIVEN** a 375px wide screen with the bid bar showing
- **WHEN** the bidder scrolls to the end of the page
- **THEN** the last discussion control is fully visible and tappable above the bar

### Requirement: Bid history marks

The item page's bid history SHALL list bids newest first. The highest bid
SHALL be marked with a green "Highest" stamp and older bids struck through.
Status stamps on the item page SHALL keep their year-round colours in every
season.

#### Scenario: Highest in season

- **GIVEN** the Christmas layer is active
- **WHEN** an item page shows its bid history
- **THEN** the highest bid's "Highest" stamp is green, not cranberry

#### Scenario: Live bid on the item page

- **WHEN** another member bids while the item page is open and realtime is connected
- **THEN** the history gains the bid as its highest line, the previous one is struck through, and the connection indicator reads "Live bids"

### Requirement: Item page is fully localised

Every label, date, time, amount and count on the item page SHALL use the
viewer's locale and the item's currency settings. No English text SHALL
remain in non-English locales.

#### Scenario: Hungarian item page

- **GIVEN** the locale is Hungarian
- **WHEN** a bidder opens an item page with an end date, bids and a discussion
- **THEN** the deadline, bid times, detail labels, gallery counter and bid ticket read in Hungarian with Hungarian date formatting

#### Scenario: Item without its own end date

- **GIVEN** an item without its own end date in an auction that has one
- **WHEN** a bidder opens the item page
- **THEN** the ticket shows the auction's closing time in the viewer's locale
