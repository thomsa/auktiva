import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessChannel,
  parseChannelName,
  parsePrivateChannel,
  parseSocketId,
  sanitizeForLog,
  type ChannelAccessDb,
} from "./channel-auth";

const members = new Set(["auction-1:member", "auction-1:creator"]);
const items = {
  published: {
    auctionId: "auction-1",
    isPublished: true,
    creatorId: "creator",
  },
  draft: { auctionId: "auction-1", isPublished: false, creatorId: "creator" },
};

const db: ChannelAccessDb = {
  auctionMember: {
    findUnique: async ({ where: { auctionId_userId: key } }) =>
      members.has(`${key.auctionId}:${key.userId}`) ? { id: "m" } : null,
  },
  auctionItem: {
    findUnique: async ({ where: { id } }) =>
      items[id as keyof typeof items] ?? null,
  },
};

function access(channelName: string, userId: string) {
  const channel = parsePrivateChannel(channelName);
  assert.ok(channel, channelName);
  return canAccessChannel(db, channel, userId);
}

test("a user channel is only for that user", async () => {
  assert.equal(await access("private-user-member", "member"), true);
  assert.equal(await access("private-user-member", "creator"), false);
});

test("an auction channel is for members only", async () => {
  assert.equal(await access("private-auction-auction-1", "member"), true);
  assert.equal(await access("private-auction-auction-1", "outsider"), false);
  assert.equal(await access("private-auction-auction-2", "member"), false);
});

test("a published item's channel is open to members of its auction", async () => {
  assert.equal(await access("private-item-published", "member"), true);
  assert.equal(await access("private-item-published", "creator"), true);
  assert.equal(await access("private-item-published", "outsider"), false);
});

test("a draft item's channel is open only to its creator", async () => {
  assert.equal(await access("private-item-draft", "creator"), true);
  assert.equal(await access("private-item-draft", "member"), false);
  assert.equal(await access("private-item-draft", "outsider"), false);
});

test("a creator who left the auction cannot open its draft's channel", async () => {
  members.delete("auction-1:creator");
  try {
    assert.equal(await access("private-item-draft", "creator"), false);
  } finally {
    members.add("auction-1:creator");
  }
});

test("a missing item's channel is refused", async () => {
  assert.equal(await access("private-item-missing", "member"), false);
});

test("socket ids must be strings in Pusher's format", () => {
  assert.equal(parseSocketId("1234.5678"), "1234.5678");
  assert.equal(
    parseSocketId("18446744073709551615.18446744073709551615"),
    "18446744073709551615.18446744073709551615",
  );
  for (const value of [
    undefined,
    null,
    1234.5678,
    ["1234.5678"],
    "",
    "1234",
    "1234.5678\n",
    "a.b",
    `${"1".repeat(21)}.1`,
  ]) {
    assert.equal(parseSocketId(value), null, inspectValue(value));
  }
});

test("channel names must be strings Pusher accepts", () => {
  assert.equal(parseChannelName("private-item-abc"), "private-item-abc");
  for (const value of [
    undefined,
    42,
    ["private-item-abc"],
    "",
    "private-item-abc\r\nforged log line",
    "private-item-a b",
    "x".repeat(201),
  ]) {
    assert.equal(parseChannelName(value), null, inspectValue(value));
  }
});

test("only Auktiva's private channel kinds are recognised", () => {
  assert.deepEqual(parsePrivateChannel("private-item-cl9abc_12-x"), {
    kind: "item",
    id: "cl9abc_12-x",
  });
  for (const name of [
    "presence-auction-1",
    "private-encrypted-item-1",
    "private-other-1",
    "private-item-",
    "public-item-1",
    `private-item-${"a".repeat(65)}`,
    "private-item-a.b",
  ]) {
    assert.equal(parsePrivateChannel(name), null, name);
  }
});

test("log values lose control characters and are capped", () => {
  const [newline, carriageReturn, nul, separator] = [
    0x0a, 0x0d, 0x00, 0x2028,
  ].map((code) => String.fromCharCode(code));
  assert.equal(
    sanitizeForLog(`a${newline}b${carriageReturn}c${nul}d${separator}e`),
    "a?b?c?d?e",
  );
  const long = sanitizeForLog("x".repeat(500));
  assert.ok(long.length < 130);
  assert.match(long, /\(500 chars\)$/);
  assert.equal(sanitizeForLog(42), "<number>");
  assert.equal(sanitizeForLog(undefined), "<undefined>");
});

function inspectValue(value: unknown) {
  return JSON.stringify(value) ?? String(value);
}
