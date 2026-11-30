# Design

## Decision: keep ended bids anonymized

Ended items are results. Recalculating them would hand a finished item to the
runner-up after the fact, which member removal also refuses to do. Cascading
them away leaves a price with no bid behind it. So `Bid.userId` becomes
nullable with `onDelete: SetNull`: the amount and time stay, the link to the
person goes. Displays show such a bid as anonymous. Re-assigning bids to a
placeholder user was rejected: it invents an account that logins, member
lists and exports would all have to hide.

Ended items the user led also get `highestBidderId` cleared, since it is a
plain string that the winner notifier would otherwise target forever.

## Scope of the cleanup

The cleanup covers every auction where the user is a member or still has
bids, so a bid on a reopened item in an auction the user already left is
recalculated too. It runs inside the deletion transaction, before the user
row is deleted.
