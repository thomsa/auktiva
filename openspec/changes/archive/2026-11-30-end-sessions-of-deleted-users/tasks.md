## 1. Fix

- [x] 1.1 A session token whose user ID is missing from the database ends the session; an existing user, a failed lookup or a token without an ID keeps it (unit test)
- [x] 1.2 Opening an auction with a stale session redirects to login instead of a 500, and signing in again works

## 2. Verification

- [x] 2.1 Checkpoint: affected unit tests and eslint on changed files pass
- [x] 2.2 Final gate: lint, tsc, npm test and the browser journey pass
