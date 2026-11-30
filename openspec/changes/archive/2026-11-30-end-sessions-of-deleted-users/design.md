# Design

No design decisions. NextAuth 4.24 clears the session cookie and returns an empty session when the `jwt` callback throws, so the callback throws when the token's user is missing instead of patching each caller.
