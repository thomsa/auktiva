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
import { generateChannelKey } from "./channel-key";
import { CHANNEL_KEY_PATTERN, Channels } from "./events";

const KEY = "0123456789abcdef0123456789abcdef";
const OLD_KEY = "fedcba9876543210fedcba9876543210";
const auctions: Record<string, { channelKey: string }> = {
  "auction-1": { channelKey: KEY },
};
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
      members.has(`${key.auctionId}:${key.userId}`)
        ? { auction: auctions[key.auctionId] }
        : null,
  },
  auctionItem: {
    findUnique: async ({ where: { id } }) => {
      const item = items[id as keyof typeof items];
      return item ? { ...item, auction: auctions[item.auctionId] } : null;
    },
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
  assert.equal(
    await access(`private-auction-auction-1-${KEY}`, "member"),
    true,
  );
  assert.equal(
    await access(`private-auction-auction-1-${KEY}`, "outsider"),
    false,
  );
  assert.equal(
    await access(`private-auction-auction-2-${KEY}`, "member"),
    false,
  );
});

test("a published item's channel is open to members of its auction", async () => {
  assert.equal(await access(`private-item-published-${KEY}`, "member"), true);
  assert.equal(await access(`private-item-published-${KEY}`, "creator"), true);
  assert.equal(
    await access(`private-item-published-${KEY}`, "outsider"),
    false,
  );
});

test("a draft item's channel is open only to its creator", async () => {
  assert.equal(await access(`private-item-draft-${KEY}`, "creator"), true);
  assert.equal(await access(`private-item-draft-${KEY}`, "member"), false);
  assert.equal(await access(`private-item-draft-${KEY}`, "outsider"), false);
});

test("a creator who left the auction cannot open its draft's channel", async () => {
  members.delete("auction-1:creator");
  try {
    assert.equal(await access(`private-item-draft-${KEY}`, "creator"), false);
  } finally {
    members.add("auction-1:creator");
  }
});

test("a missing item's channel is refused", async () => {
  assert.equal(await access(`private-item-missing-${KEY}`, "member"), false);
});

test("auction and item channels under an old channel key are refused", async () => {
  assert.equal(
    await access(`private-auction-auction-1-${OLD_KEY}`, "member"),
    false,
  );
  assert.equal(
    await access(`private-item-published-${OLD_KEY}`, "member"),
    false,
  );
  assert.equal(await access(`private-item-draft-${OLD_KEY}`, "creator"), false);
  // A key that differs only in case is another key.
  assert.equal(
    await access(`private-item-published-${KEY.toUpperCase()}`, "member"),
    false,
  );
});

test("auction and item channels without a channel key are not recognised", () => {
  for (const name of [
    "private-auction-auction-1",
    "private-item-published",
    `private-item-published-${KEY.slice(1)}`,
    `private-item-published${KEY}`,
  ]) {
    assert.equal(parsePrivateChannel(name), null, name);
  }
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
  assert.deepEqual(parsePrivateChannel(`private-item-cl9abc_12-x-${KEY}`), {
    kind: "item",
    id: "cl9abc_12-x",
    channelKey: KEY,
  });
  assert.deepEqual(parsePrivateChannel("private-user-cl9abc_12-x"), {
    kind: "user",
    id: "cl9abc_12-x",
  });
  for (const name of [
    "presence-auction-1",
    "private-encrypted-item-1",
    "private-other-1",
    "private-item-",
    `private-item--${KEY}`,
    "public-item-1",
    `private-item-${"a".repeat(65)}-${KEY}`,
    `private-item-a.b-${KEY}`,
    "private-user-a.b",
  ]) {
    assert.equal(parsePrivateChannel(name), null, name);
  }
});

test("the channel key splits off an id that contains dashes", () => {
  // The key has a fixed length, so the last 32 characters are always the
  // key, even when the id itself ends in something that looks like one.
  const trickyId = `a-${"b".repeat(32)}`;
  assert.deepEqual(parsePrivateChannel(Channels.item(trickyId, KEY)), {
    kind: "item",
    id: trickyId,
    channelKey: KEY,
  });
});

test("generated keys are new, URL-safe and fit the channel name rules", () => {
  const keys = new Set(Array.from({ length: 200 }, generateChannelKey));
  assert.equal(keys.size, 200);
  for (const key of keys) {
    assert.match(key, CHANNEL_KEY_PATTERN);
    const auction = Channels.privateAuction("c".repeat(25), key);
    assert.equal(parseChannelName(auction), auction);
    assert.deepEqual(parsePrivateChannel(auction), {
      kind: "auction",
      id: "c".repeat(25),
      channelKey: key,
    });
  }
  // The longest name: an id at the 64-character cap.
  assert.ok(Channels.privateAuction("c".repeat(64), KEY).length <= 200);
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
