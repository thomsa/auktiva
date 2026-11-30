## Why

A signed-in session whose user no longer exists, after an account deletion or a rebuilt database, still passes `getServerSession`. Pages then write with that user ID, and the auction page's auto-join fails with `SQLITE_CONSTRAINT_FOREIGNKEY`, a 500.

## What Changes

- The NextAuth `jwt` callback checks that the session's user still exists. When it does not, the session ends: NextAuth clears the session cookie and `getServerSession` returns no session, so pages redirect to login and APIs answer 401.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a fix to existing behavior.

## Impact

`src/lib/auth.ts`, a new `src/lib/auth/session-user.ts` with its unit test. One primary-key lookup per session read.
