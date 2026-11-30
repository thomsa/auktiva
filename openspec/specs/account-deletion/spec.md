# account-deletion Specification

## Purpose

Defines what deleting an account does to the bids and auction outcomes of
the deleted user.

## Requirements

### Requirement: Account deletion keeps auction outcomes consistent

When a user deletes their account, the system SHALL delete their bids on
items that are still open and recalculate each such item's current bid and
leader from the remaining bids. Bids on ended items SHALL be kept without a
link to the deleted user, and ended items SHALL keep their final price but
name no leader, so no winner notification is sent to the deleted account.

#### Scenario: The leading bidder deletes their account

- **GIVEN** an open item where Alice leads at 603 and Bob's highest bid is 550
- **WHEN** Alice deletes her account
- **THEN** the item's current bid is 550, Bob leads and is told so, the next minimum bid follows from 550, and Bob is notified as the winner when the item ends
