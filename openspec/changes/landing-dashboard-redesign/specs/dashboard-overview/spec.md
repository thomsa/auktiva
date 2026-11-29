# Spec Delta

## Purpose

Defines the signed-in dashboard's summary of a member's bidding, their bid
and listing rows, and their auction cards.

## ADDED Requirements

### Requirement: Bidding tally in the header

When the member has placed bids, the dashboard header SHALL show a tally of
their total bids, their total bid amount with one figure per currency, the
number of items they bid on, and how many they are currently winning, with
the same values the dashboard reports today.

#### Scenario: Member with bids in two currencies

- **GIVEN** a member with 23 bids on 9 items in EUR and GBP auctions, winning 4
- **WHEN** they open the dashboard
- **THEN** the header shows 23 total bids, one EUR and one GBP bid amount, 9 items bid on and 4 currently winning in green

#### Scenario: Member without bids

- **WHEN** a member who has never bid opens the dashboard
- **THEN** no tally is shown

#### Scenario: Phone tally

- **GIVEN** a 375px wide screen
- **WHEN** the tally renders
- **THEN** it shows two cells per row without truncating any value

### Requirement: Bid and listing rows

The dashboard SHALL list the member's active bids and listings as ruled rows,
each with a thumbnail, the item and auction names, a status stamp and the
amount in bid ink. Each row SHALL be one link to the item.

#### Scenario: Outbid row

- **GIVEN** the member has been outbid on an item
- **WHEN** the dashboard lists their active bids
- **THEN** that row shows an amber Outbid stamp and the amount in pen with the item's currency formatting

#### Scenario: Keyboard

- **WHEN** a keyboard user tabs through the rows
- **THEN** each row receives one visible pen focus ring and Enter opens the item

### Requirement: Auction cards

The dashboard SHALL show each of the member's auctions as a sheet card with
its photo, role stamp, name, description, item and member counts, and its
closing time in red marker, or an Ended stamp once it has ended.

#### Scenario: Ended auction

- **WHEN** the dashboard shows an auction that has ended
- **THEN** its photo is greyscale, it carries a navy Ended stamp, and the card opens the results page

#### Scenario: Running auction

- **WHEN** the dashboard shows a running auction with an end date
- **THEN** its card shows the closing time in red marker and the member's role as a stamp
