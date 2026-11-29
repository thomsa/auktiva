# Spec Delta

## Purpose

Defines how the auction page shows bids live, what it tells each member about
their own standing, and how it keeps working when realtime is unavailable,
without exposing hidden bidders.

## ADDED Requirements

### Requirement: Bids reach the auction page live

When a bid is accepted, every member with that auction's page open SHALL see
the lot's current bid, bid count and recent bids update without reloading,
while realtime is connected. The same event SHALL keep reaching the item
page.

#### Scenario: Another member bids

- **GIVEN** two members have the auction page open and realtime is connected
- **WHEN** one of them bids on a lot from its item page
- **THEN** the other member's lot ticket shows the new current bid and bid count within a few seconds, without a page reload

#### Scenario: Item page still updates

- **WHEN** a bid is accepted on an item
- **THEN** members viewing that item's page receive the same bid live as before

### Requirement: Hidden bidders stay hidden everywhere

Bidder names on lot tickets and in live bid events SHALL follow the shared
bidder visibility rule for every member, including the item owner and
auction admins: a bidder hidden by the auction's anonymity setting, a
per-bid anonymous choice or the legacy item flag SHALL be shown as
"Anonymous", and the live event SHALL carry neither their name nor their id.

#### Scenario: Anonymous auction

- **GIVEN** an auction whose bidder visibility is anonymous
- **WHEN** a member bids and others watch the auction page
- **THEN** every watcher's ticket, including the item owner's, shows "Anonymous" for that bid and the received event contains no bidder name or id

#### Scenario: Per-bid anonymity

- **GIVEN** an auction where bidders choose per bid and one bid was placed anonymously
- **WHEN** any member other than that bidder views the lot's ticket
- **THEN** the anonymous bid shows as "Anonymous" and named bids show their bidder's name

#### Scenario: Your own anonymous bid

- **GIVEN** a member placed an anonymous bid
- **WHEN** that member views the lot's ticket after a refresh
- **THEN** the line reads "You (anonymous)" for them only

### Requirement: Auction details include recent bids and lot numbers

The auction details response SHALL include, for each item the viewer may
see, its lot number (or none for a draft), the time of its last bid, and at
most its three most recent bids in the member view. Each bid SHALL be marked
when it is the viewer's own.

#### Scenario: Details for a member

- **WHEN** a member requests an auction's details
- **THEN** each published item carries its lot number, last bid time and up to three most recent bids, newest first, with hidden bidders unnamed

#### Scenario: Not a member

- **WHEN** a signed-in user who is not a member requests an auction's details
- **THEN** the request is refused as it is today

### Requirement: Your standing at a glance

The auction page SHALL tell a member who has bid on running lots how many
they are winning and how many they have been outbid on, updating as bids
arrive. Owners and admins SHALL also see a tally of the auction's status,
time left, total bids, and how many items have bids out of all items.

#### Scenario: Outbid while watching

- **GIVEN** a member is winning two lots and watching the auction page
- **WHEN** another member outbids them on one lot
- **THEN** the page reads "Your bids: 1 winning · 1 outbid" and that lot's stamp changes to Outbid

#### Scenario: No bids yet

- **GIVEN** a member who has not bid on any running lot
- **WHEN** they open the auction page
- **THEN** no "Your bids" line is shown

#### Scenario: Organizer tally

- **GIVEN** the auction owner opens an auction with 9 published items, 8 of which have bids
- **WHEN** a first bid lands on the ninth
- **THEN** the tally's bid total increases by one and "Items with bids" changes from 8 of 9 to 9 of 9

### Requirement: Connection state is visible

When realtime is configured, the auction page SHALL show whether live bids
are connected, connecting or paused. When realtime is not configured, no
connection indicator SHALL be shown.

#### Scenario: Connected

- **GIVEN** realtime is configured and connected
- **WHEN** a member views the auction page
- **THEN** a green "Live bids" indicator shows

#### Scenario: Connection lost

- **GIVEN** the realtime connection drops while the page is open
- **WHEN** the client cannot reconnect
- **THEN** the indicator reads that live bids are paused and the page keeps updating by polling

### Requirement: Polling fallback

The auction page SHALL refresh its lots by polling every few seconds when
realtime is disabled, connecting or failed, and SHALL still refresh at a
slower interval while realtime is connected, so changes that are not
broadcast (edits, removals, closing) appear without a reload.

#### Scenario: Realtime disabled

- **GIVEN** a self-hosted instance without realtime
- **WHEN** a member bids from another browser
- **THEN** the auction page shows the new bid within about five seconds

#### Scenario: Item edited while live

- **GIVEN** realtime is connected
- **WHEN** an admin renames a lot
- **THEN** the auction page shows the new name within about thirty seconds without a reload

#### Scenario: New lot published

- **GIVEN** realtime is connected
- **WHEN** a lot is published for the first time
- **THEN** it appears on open auction pages without waiting for the slow refresh
