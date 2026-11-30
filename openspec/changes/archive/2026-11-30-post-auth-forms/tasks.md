## 1. Fix

- [x] 1.1 Login, register, forgot-password and reset-password forms declare `method="post"`
- [x] 1.2 A submit with JavaScript disabled sends a POST and leaves no email or password in the URL
- [x] 1.3 A hydrated login, registration and password reset request still work as before

## 2. Verification

- [x] 2.1 Checkpoint: eslint on changed files passes
- [x] 2.2 Final gate: lint, tsc, npm test and browser journeys pass
