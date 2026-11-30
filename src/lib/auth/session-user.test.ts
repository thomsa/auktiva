import test from "node:test";
import assert from "node:assert/strict";
import {
  SessionUserMissingError,
  assertSessionUserExists,
} from "@/lib/auth/session-user";

test("keeps the session when its user exists", async () => {
  await assert.doesNotReject(
    assertSessionUserExists("user-1", async () => true),
  );
});

test("ends the session when its user is missing", async () => {
  await assert.rejects(
    assertSessionUserExists("deleted-user", async () => false),
    SessionUserMissingError,
  );
});

test("keeps the session when the user lookup fails", async () => {
  await assert.doesNotReject(
    assertSessionUserExists("user-1", async () => {
      throw new Error("SQLITE_BUSY");
    }),
  );
});

test("skips the lookup when the token has no user ID", async () => {
  let lookups = 0;
  await assert.doesNotReject(
    assertSessionUserExists(undefined, async () => {
      lookups += 1;
      return false;
    }),
  );
  assert.equal(lookups, 0);
});
