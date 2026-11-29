# Spec Delta

## Purpose

Defines the auction's full-screen presentation view for a screen in the
hall: who can open it, what it shows, how it orders and updates lots, and
what it must never reveal.

## ADDED Requirements

### Requirement: Opening the TV view

Owners and admins SHALL find an "Open TV view" action on the auction page
that opens the TV view in a new tab. Any member of the auction SHALL be able
to open the TV view's address; non-members and signed-out visitors SHALL be
treated as on the auction page.

#### Scenario: Owner opens the TV view

- **GIVEN** the auction owner is on the auction page
- **WHEN** they choose "Open TV view"
- **THEN** a new tab shows the TV view for that auction

#### Scenario: Bidder sees no button

- **WHEN** a member with the bidder role opens the auction page
- **THEN** no "Open TV view" action is shown

#### Scenario: Non-member

- **WHEN** a signed-in user who is not a member opens the TV view's address
- **THEN** they get the same response as opening that auction's page

#### Scenario: Signed out

- **WHEN** a signed-out visitor opens the TV view's address
- **THEN** they are sent to sign in and returned to the TV view afterwards

### Requirement: Presentation without app chrome

The TV view SHALL fill the screen without the top bar, tab bar or page
navigation. It SHALL show the auction name, the total bids so far, the number
of bids, how many lots have bids out of all lots, a countdown to the close,
and the latest bid.

#### Scenario: Top line

- **GIVEN** an auction with 9 lots, 8 with bids, 57 bids in total, closing in 2 days
- **WHEN** the TV view opens
- **THEN** it shows the name, "Total bids so far", "57 bids", "8 of 9 lots have bids", a countdown in red marker and the latest bid, with no app navigation

#### Scenario: Auction without an end date

- **WHEN** the TV view shows an auction with no end date
- **THEN** no countdown is shown

#### Scenario: After the close

- **WHEN** the auction's end time passes while the TV view is open
- **THEN** the countdown is replaced by "Bidding closed"

### Requirement: Total bids so far never implies collected money

The total SHALL be the sum of the current highest bids, labelled "Total bids
so far" with a note that it is the sum of the current highest bids and is
settled offline. It SHALL NOT be described as money raised or collected.
When lots use different currencies, the view SHALL show one total per
currency instead of a combined figure.

#### Scenario: One currency

- **GIVEN** every lot uses EUR and the current top bids sum to 1,240
- **WHEN** the TV view renders
- **THEN** it shows one "Total bids so far" figure of 1,240 EUR with a note that it is settled offline

#### Scenario: Never described as raised money

- **WHEN** the TV view renders in any locale
- **THEN** the total's label and note do not say the amount was raised, collected or paid

#### Scenario: Mixed currencies

- **GIVEN** lots in EUR and GBP
- **WHEN** the TV view renders
- **THEN** it shows a separate total for EUR and for GBP and no combined figure

#### Scenario: Total counts up

- **WHEN** a new bid raises a lot's top bid
- **THEN** the total counts up to the new sum, or changes at once under reduced motion

### Requirement: Most recent bid first

The TV view SHALL show lots as paper tickets in a five-wide grid, ordered by
their most recent bid, newest first, with lots without bids after them in lot
order. When more than nine lots exist, it SHALL show the nine most recently
bid lots. A "Bid from your phone" ticket SHALL follow the last lot. Drafts
SHALL never appear.

#### Scenario: Ordering

- **GIVEN** three lots last bid 2, 5 and 9 minutes ago and one lot without bids
- **WHEN** the TV view renders
- **THEN** the tickets appear newest bid first, the lot without bids comes last, and the join ticket follows it

#### Scenario: More than nine lots

- **GIVEN** an auction with 14 lots, 11 of which have bids
- **WHEN** the TV view renders
- **THEN** it shows the 9 lots with the most recent bids, then the join ticket

#### Scenario: Join ticket

- **WHEN** the TV view renders
- **THEN** the join ticket shows the site's address and tells guests to use their invite link or ask an organizer, and shows no invite link or code

### Requirement: Live reordering

When a bid arrives, the TV view SHALL move that lot's ticket to the front
with a layout animation, write the bid onto its ticket, mark it with a static
"New bid" stamp, and update the top line. Under reduced motion, tickets SHALL
reorder without animating. When realtime is unavailable, the view SHALL keep
updating by polling.

#### Scenario: New bid

- **GIVEN** the TV view shows lot 12 in fourth place
- **WHEN** a bid lands on lot 12
- **THEN** its ticket moves to the first slot, the others shift along, its ladder shows the new bid, it alone carries a "New bid" stamp that does not pulse, and the latest bid line names lot 12

#### Scenario: Lot outside the shown nine

- **GIVEN** more than nine lots and a lot not currently shown
- **WHEN** a bid lands on that lot
- **THEN** it enters at the front and the lot with the oldest last bid leaves the grid

#### Scenario: Reduced motion

- **GIVEN** the operating system requests reduced motion
- **WHEN** a bid lands
- **THEN** the ticket appears in the first slot without a move animation and the total changes at once

#### Scenario: Realtime off

- **GIVEN** realtime is not configured
- **WHEN** a member bids from a phone
- **THEN** the TV view shows the bid within about five seconds

### Requirement: The TV shows the member view

Bidder names on the TV view SHALL follow the shared bidder visibility rule
as any member sees it, whoever is signed in on the screen. The TV view SHALL
never label a bid as "You" and SHALL never show winning or outbid standings.

#### Scenario: Organizer signed in on the TV

- **GIVEN** the item owner is signed in on the TV view in an auction where a bidder chose anonymity
- **WHEN** that bidder bids
- **THEN** the TV shows "Anonymous" for that bid

#### Scenario: Own bid on the TV account

- **GIVEN** the member signed in on the TV view has bid on a lot
- **WHEN** the TV shows that lot
- **THEN** the bid shows the member's visible name or "Anonymous", never "You", and no Winning or Outbid stamp appears

### Requirement: Screen controls

The TV view SHALL offer a full-screen toggle where the browser supports it
and a way back to the auction. After 3.5 seconds without input, it SHALL hide
the cursor and controls, and SHALL show them again on any mouse, touch or
key input.

#### Scenario: Idle screen

- **WHEN** no input happens for 3.5 seconds
- **THEN** the cursor and controls are hidden and the lots and top line stay

#### Scenario: Keyboard wake

- **GIVEN** the controls are hidden
- **WHEN** a keyboard user presses Tab
- **THEN** the controls reappear before any of them receives visible focus

#### Scenario: Full screen

- **WHEN** a user chooses Full screen in a supporting browser
- **THEN** the view fills the display and the control changes to Exit full screen

### Requirement: Season on the TV

While the Christmas layer is active, the TV view SHALL show the garland
under its top line, gift-tag lot numbers and ribbon-edged tickets, with the
year-round colours for amounts, the marker and stamps.

#### Scenario: TV in season

- **GIVEN** the Christmas layer is active
- **WHEN** the TV view renders
- **THEN** the garland hangs under the top line without covering it, and lot numbers are gift tags
