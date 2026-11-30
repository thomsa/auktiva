## Why

The login, register, forgot-password and reset-password forms have no `method`. A submit before React hydrates falls back to a native GET, which puts the email and password in the URL, browser history and server logs.

## What Changes

- These four forms declare `method="post"`, so a pre-hydration submit posts to the same page and keeps credentials out of the URL.
- The hydrated submit path is unchanged: `onSubmit` still prevents the native submit and calls the existing handlers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a fix to existing behavior.

## Impact

`src/pages/login.tsx`, `src/pages/register.tsx`, `src/pages/forgot-password.tsx`, `src/pages/reset-password.tsx`. The settings password form has no named inputs, so a native submit sends no values and it stays as it is.
