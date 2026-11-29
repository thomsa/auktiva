# Proposal

## Why

Deleting an account cascades its bids away but leaves `currentBid` and
`highestBidderId` on the items it led. Active items keep a price nobody bid,
the runner-up never leads again, and the winner notifier retries a deleted
user forever. Ended items also lose their bid history.

## What Changes

- Account deletion runs the member bid cleanup in its own transaction:
  bids on active items are deleted and each affected item is recalculated,
  so the runner-up leads at their own bid. Restored leaders are told and
  `item:updated` is published, as when a member is removed.
- Bids on ended items are kept and anonymized: `Bid.userId` becomes nullable
  with `onDelete: SetNull`. Ended items the user led keep their price and
  drop the plain `highestBidderId`, so no winner notification targets a
  deleted user.

## Capabilities

### New Capabilities

- `account-deletion`: what deleting an account does to bids and outcomes.

### Modified Capabilities

None.

## Impact

`prisma/schema.prisma` plus a migration, `user.service.ts`,
`member.service.ts`, and readers of `bid.user` that must accept a deleted
bidder.
