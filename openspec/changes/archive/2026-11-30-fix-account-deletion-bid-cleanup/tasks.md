# Tasks

## 1. Schema

- [x] 1.1 Make `Bid.userId` nullable with `onDelete: SetNull` and add a migration that keeps existing bids.
- [x] 1.2 Readers of `bid.user` and `bid.userId` treat a missing bidder as anonymous; `npx tsc --noEmit` passes.

## 2. Account deletion

- [x] 2.1 `deleteUserAccount` runs the member bid cleanup for every auction where the user is a member or has bids, inside the deletion transaction, and clears `highestBidderId` on ended items the user led.
- [x] 2.2 After commit it publishes `item:updated` for each affected item and tells each restored leader.

## 3. Tests

- [x] 3.1 Leader deletion on an open item: runner-up leads at 550, minimum next bid follows from 550, the runner-up is notified as winner after the end.
- [x] 3.2 Deletion after the end: the bid is kept anonymized, the price stays, and no winner notification targets the deleted user.
