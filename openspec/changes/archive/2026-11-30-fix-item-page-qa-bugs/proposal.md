## Why

E2E QA of main (da31c51) found six low-severity bugs in new-item announcements, member removal and the item page. All predate v1.24.0.

## What Changes

- New-item emails, in-app notifications and `item:created` build the image URL with the storage `getPublicUrl` helper; emails get it as an absolute URL.
- Removing or losing a member notifies an item's leader with "You're back in the lead!" only when the leader changed.
- Bid times on the item page use the app locale and time zone, so server and client render the same text.
- The items sidebar shows the live current bid of the viewed item.
- A bid or end request for one item that resolves after moving to another item no longer shows its error, toast or loading state there.
- Realtime channels nothing uses any more are unsubscribed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. These are fixes to existing behavior.

## Impact

`src/lib/services/item.service.ts`, `src/lib/services/member.service.ts`, `src/pages/auctions/[id]/items/[itemId].tsx`, `src/hooks/realtime/usePusher.ts`, a new channel subscription helper in `src/lib/realtime`, and tests.
