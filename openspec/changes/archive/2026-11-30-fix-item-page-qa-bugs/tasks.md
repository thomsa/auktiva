## 1. Fixes

- [x] 1.1 New-item notifications, emails and `item:created` use `getPublicUrl`; emails get an absolute URL (unit test)
- [x] 1.2 "You're back in the lead!" is sent only when an item's leader changed after a member's bids were removed (unit test)
- [x] 1.3 Bid history times use the next-intl formatter with the app locale and time zone; no React #418 on the item page
- [x] 1.4 The items sidebar shows the viewed item's live current bid
- [x] 1.5 Bid and end results that resolve after navigating to another item are ignored on that item
- [x] 1.6 Channels no consumer holds are unsubscribed; shared channels stay while any consumer holds them (unit test)

## 2. Verification

- [x] 2.1 Checkpoint: affected unit tests and eslint on changed files pass
- [x] 2.2 Final gate: lint, tsc, npm test and browser journeys pass
