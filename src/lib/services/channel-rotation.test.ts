import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import fs from "node:fs";
import { createServer, type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { applyMigrations } from "@/lib/testing/apply-migrations";

/**
 * When a member loses access, the auction's channel key rotates before the
 * user's sockets are closed, every later publish uses the new channel names,
 * and the remaining members are told on their own channels to move. A socket
 * still subscribed to an old name (signed in or not) receives nothing more.
 * Runs against a throwaway SQLite database and a stand-in realtime server
 * that records every request.
 */

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-rotation-"));
const dbFile = path.join(tmpDir, "test.db");

type Services = {
  prisma: typeof import("@/lib/prisma").prisma;
  members: typeof import("@/lib/services/member.service");
  users: typeof import("@/lib/services/user.service");
  bids: typeof import("@/lib/services/bid.service");
  discussions: typeof import("@/lib/services/discussion.service");
  reopen: typeof import("@/lib/services/auction-reopen.service");
  channelAuth: typeof import("@/lib/realtime/channel-auth");
};
let services: Services;
let server: Server;

interface Trigger {
  name: string;
  channels: string[];
  data: unknown;
}
const triggers: Trigger[] = [];
/** For each terminate request: the user and the auction keys at that time. */
const terminations: { userId: string; keys: Record<string, string> }[] = [];
/**
 * When set, the stand-in server gives this auction a new key after recording
 * a terminate request, as if a second removal committed before the first
 * one's publishes ran.
 */
let rotateOnTerminate: string | null = null;
const previousEnv = process.env;

async function currentKeys(): Promise<Record<string, string>> {
  const auctions = await services.prisma.auction.findMany({
    select: { id: true, channelKey: true },
  });
  return Object.fromEntries(auctions.map((a) => [a.id, a.channelKey]));
}

before(async () => {
  server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", async () => {
      const url = request.url ?? "";
      const terminate =
        /^\/apps\/test-app-id\/users\/([^/]+)\/terminate_connections/.exec(url);
      if (request.method === "POST" && terminate) {
        terminations.push({
          userId: terminate[1],
          keys: await currentKeys(),
        });
        if (rotateOnTerminate) {
          await services.prisma.auction.update({
            where: { id: rotateOnTerminate },
            data: { channelKey: randomUUID().replace(/-/g, "") },
          });
        }
      } else if (
        request.method === "POST" &&
        url.startsWith("/apps/test-app-id/events")
      ) {
        const parsed = JSON.parse(body) as {
          name: string;
          channels: string[];
          data: string;
        };
        triggers.push({
          name: parsed.name,
          channels: parsed.channels,
          data: JSON.parse(parsed.data),
        });
      }
      response.writeHead(200, { "content-type": "application/json" });
      response.end("{}");
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  process.env = {
    ...previousEnv,
    DATABASE_URL: `file:${dbFile.replace(/\\/g, "/")}`,
    NEXT_PUBLIC_REALTIME_DRIVER: "soketi",
    NEXT_PUBLIC_SOKETI_APP_KEY: "test-app-key",
    SOKETI_HOST: "127.0.0.1",
    SOKETI_PORT: String(address.port),
    SOKETI_USE_TLS: "false",
    SOKETI_APP_ID: "test-app-id",
    SOKETI_APP_SECRET: "test-app-secret",
  };
  delete process.env.EMAIL_PROVIDER;
  delete process.env.BREVO_API_KEY;

  const { prisma } = await import("@/lib/prisma");
  services = {
    prisma,
    members: await import("@/lib/services/member.service"),
    users: await import("@/lib/services/user.service"),
    bids: await import("@/lib/services/bid.service"),
    discussions: await import("@/lib/services/discussion.service"),
    reopen: await import("@/lib/services/auction-reopen.service"),
    channelAuth: await import("@/lib/realtime/channel-auth"),
  };
  await applyMigrations(prisma);

  // a1: a small auction. a2: 150 members, more than one trigger request holds.
  const crowd = Array.from({ length: 150 }, (_, i) => `crowd${i}`);
  await prisma.user.createMany({
    data: ["owner", "alice", "bob", "carol", "dave", ...crowd].map((id) => ({
      id,
      email: `${id}@example.test`,
      name: id,
    })),
  });
  await prisma.currency.create({
    data: { code: "EUR", name: "Euro", symbol: "€" },
  });
  for (const id of ["a1", "a2"]) {
    await prisma.auction.create({
      data: { id, name: `Auction ${id}`, creatorId: "owner" },
    });
  }
  await prisma.auctionMember.createMany({
    data: [
      { auctionId: "a1", userId: "owner", role: "OWNER" },
      ...["alice", "bob", "carol", "dave"].map((userId) => ({
        auctionId: "a1",
        userId,
        role: "BIDDER" as const,
      })),
      { auctionId: "a2", userId: "owner", role: "OWNER" },
      ...[...crowd, "dave"].map((userId) => ({
        auctionId: "a2",
        userId,
        role: "BIDDER" as const,
      })),
    ],
  });
  await prisma.auctionItem.create({
    data: {
      id: "item1",
      auctionId: "a1",
      name: "Vase",
      currencyCode: "EUR",
      creatorId: "owner",
      isPublished: true,
      startingBid: 1,
    },
  });
});

beforeEach(() => {
  triggers.length = 0;
  terminations.length = 0;
});

after(async () => {
  process.env = previousEnv;
  server?.closeAllConnections();
  server?.close();
  await services?.prisma.$disconnect();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function keyOf(auctionId: string): Promise<string> {
  const auction = await services.prisma.auction.findUniqueOrThrow({
    where: { id: auctionId },
    select: { channelKey: true },
  });
  return auction.channelKey;
}

/** Wait for background publishes the services started. */
async function waitFor(check: () => boolean, what: string) {
  const deadline = Date.now() + 5000;
  while (!check()) {
    if (Date.now() > deadline) assert.fail(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

function rotatedTriggers(auctionId: string) {
  return triggers.filter(
    (trigger) =>
      trigger.name === "channels:rotated" &&
      (trigger.data as { auctionId?: string }).auctionId === auctionId,
  );
}

async function canSubscribe(channelName: string, userId: string) {
  const channel = services.channelAuth.parsePrivateChannel(channelName);
  assert.ok(channel, channelName);
  return services.channelAuth.canAccessChannel(
    services.prisma,
    channel,
    userId,
  );
}

test("every auction has its own channel key from creation", async () => {
  const [a1, a2] = [await keyOf("a1"), await keyOf("a2")];
  assert.match(a1, /^[A-Za-z0-9_-]{32}$/);
  assert.match(a2, /^[A-Za-z0-9_-]{32}$/);
  assert.notEqual(a1, a2);
});

test("removing a member rotates the key before closing their sockets and moves later publishes", async () => {
  const oldKey = await keyOf("a1");
  const oldItemChannel = `private-item-item1-${oldKey}`;
  const oldAuctionChannel = `private-auction-a1-${oldKey}`;
  assert.equal(await canSubscribe(oldItemChannel, "alice"), true);

  const member = await services.prisma.auctionMember.findUniqueOrThrow({
    where: { auctionId_userId: { auctionId: "a1", userId: "alice" } },
  });
  await services.members.removeMember(member.id);

  const newKey = await keyOf("a1");
  assert.notEqual(newKey, oldKey);
  // The new key was committed when the removed user's sockets were closed.
  assert.deepEqual(
    terminations.map((t) => [t.userId, t.keys.a1]),
    [["alice", newKey]],
  );

  // The remaining members are told, without the key; alice is not.
  await waitFor(() => rotatedTriggers("a1").length > 0, "channels:rotated");
  const rotated = rotatedTriggers("a1");
  assert.deepEqual(
    rotated.map((t) => t.data),
    [{ auctionId: "a1" }],
  );
  assert.deepEqual(
    rotated.flatMap((t) => t.channels).sort(),
    ["bob", "carol", "dave", "owner"].map((id) => `private-user-${id}`),
  );

  // Old names are refused, the new ones are open to members only.
  assert.equal(await canSubscribe(oldItemChannel, "bob"), false);
  assert.equal(await canSubscribe(oldAuctionChannel, "bob"), false);
  assert.equal(await canSubscribe(`private-item-item1-${newKey}`, "bob"), true);
  assert.equal(await canSubscribe(`private-auction-a1-${newKey}`, "bob"), true);
  assert.equal(
    await canSubscribe(`private-item-item1-${newKey}`, "alice"),
    false,
  );

  // A bid and a discussion after the removal publish only to the new names.
  triggers.length = 0;
  await services.bids.placeBid("item1", "bob", { amount: 5 }, "VISIBLE");
  await services.discussions.createDiscussion("item1", "bob", {
    content: "Lovely glaze",
  });
  await waitFor(
    () =>
      triggers.some((t) => t.name === "bid:new") &&
      triggers.some((t) => t.name === "discussion:new"),
    "bid and discussion publishes",
  );
  const published = triggers.flatMap((t) => t.channels);
  assert.ok(published.includes(`private-item-item1-${newKey}`));
  assert.ok(published.every((channel) => !channel.endsWith(oldKey)));
});

test("leaving an auction rotates its key and tells the members who stay", async () => {
  const oldKey = await keyOf("a1");
  await services.members.leaveAuction("a1", "bob");

  const newKey = await keyOf("a1");
  assert.notEqual(newKey, oldKey);
  assert.deepEqual(
    terminations.map((t) => [t.userId, t.keys.a1]),
    [["bob", newKey]],
  );
  await waitFor(() => rotatedTriggers("a1").length > 0, "channels:rotated");
  assert.deepEqual(
    rotatedTriggers("a1")
      .flatMap((t) => t.channels)
      .sort(),
    ["carol", "dave", "owner"].map((id) => `private-user-${id}`),
  );
});

test("a failed leave rotates nothing", async () => {
  const before = await currentKeys();
  await assert.rejects(services.members.leaveAuction("a1", "nobody"));
  assert.deepEqual(await currentKeys(), before);
  assert.deepEqual(terminations, []);
});

test("deleting an account rotates every auction the user was in, in batches of 100", async () => {
  const before = await currentKeys();
  const result = await services.users.deleteUserAccount(
    "dave",
    "dave@example.test",
    { confirmEmail: "dave@example.test" },
  );
  assert.equal(result.success, true);

  const afterKeys = await currentKeys();
  assert.notEqual(afterKeys.a1, before.a1);
  assert.notEqual(afterKeys.a2, before.a2);
  assert.deepEqual(terminations, [{ userId: "dave", keys: afterKeys }]);

  // a2 keeps the owner and 150 others: two requests, none over 100 channels.
  await waitFor(
    () =>
      rotatedTriggers("a2").flatMap((t) => t.channels).length === 151 &&
      rotatedTriggers("a1").length > 0,
    "channels:rotated for both auctions",
  );
  const a2Requests = rotatedTriggers("a2");
  assert.deepEqual(
    a2Requests.map((t) => t.channels.length),
    [100, 51],
  );
  assert.ok(a2Requests.every((t) => !t.channels.includes("private-user-dave")));
});

async function getRealtimeChannels(auctionId: string, userId: string) {
  const { requireMembership } = await import("@/lib/api/middleware");
  const route = await import("@/pages/api/auctions/[id]/realtime-channels");
  let status = 0;
  let body: unknown;
  const res = {
    setHeader() {
      return res;
    },
    status(code: number) {
      status = code;
      return res;
    },
    json(value: unknown) {
      body = value;
      return res;
    },
  } as unknown as import("next").NextApiResponse;
  try {
    await requireMembership(route.getRealtimeChannels)(
      {} as import("next").NextApiRequest,
      res,
      {
        params: { id: auctionId },
        session: {
          user: { id: userId, email: `${userId}@example.test` },
          expires: "2999-01-01T00:00:00.000Z",
        },
      },
    );
  } catch (error) {
    status = (error as { statusCode?: number }).statusCode ?? 500;
  }
  return { status, body };
}

test("the realtime-channels endpoint gives members the current key and refuses others", async () => {
  assert.deepEqual(await getRealtimeChannels("a1", "carol"), {
    status: 200,
    body: { channelKey: await keyOf("a1") },
  });
  // alice was removed and bob left in the tests above.
  assert.equal((await getRealtimeChannels("a1", "alice")).status, 403);
  assert.equal((await getRealtimeChannels("a1", "bob")).status, 403);
});

/**
 * Install a SQLite trigger that gives a1 a new channel key on `event`, as if
 * a removal committed after the service had read the item and its auction
 * but before its publish ran.
 */
async function rotateA1On(name: string, event: string) {
  await services.prisma.$executeRawUnsafe(
    `CREATE TRIGGER ${name} AFTER ${event} BEGIN
       UPDATE auctions SET channelKey = lower(hex(randomblob(16)))
       WHERE id = 'a1';
     END`,
  );
}

async function dropTrigger(name: string) {
  await services.prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${name}`);
}

function channelsOf(event: string): string[] {
  return triggers
    .filter((trigger) => trigger.name === event)
    .flatMap((trigger) => trigger.channels);
}

test("bid, discussion and reopen publishes use the key current at publish time", async () => {
  const triggerNames = [
    "rotate_on_bid",
    "rotate_on_discussion",
    "rotate_on_discussion_delete",
    "rotate_on_reopen",
  ];
  await rotateA1On("rotate_on_bid", "INSERT ON bids");
  await rotateA1On("rotate_on_discussion", "INSERT ON item_discussions");
  await rotateA1On("rotate_on_discussion_delete", "DELETE ON item_discussions");
  await rotateA1On(
    "rotate_on_reopen",
    "UPDATE OF endDate ON auction_items WHEN NEW.endDate IS NULL",
  );
  try {
    // A bid: the key changes as the bid row is written, after placeBid
    // loaded the item and its auction.
    let before = await keyOf("a1");
    await services.bids.placeBid("item1", "carol", { amount: 10 }, "VISIBLE");
    let current = await keyOf("a1");
    assert.notEqual(current, before);
    await waitFor(() => channelsOf("bid:new").length > 0, "bid:new");
    assert.deepEqual(channelsOf("bid:new"), [
      `private-item-item1-${current}`,
      `private-auction-a1-${current}`,
    ]);

    // A new discussion, then its deletion.
    before = current;
    const discussion = await services.discussions.createDiscussion(
      "item1",
      "carol",
      { content: "Is the lid included?" },
    );
    current = await keyOf("a1");
    assert.notEqual(current, before);
    await waitFor(
      () => channelsOf("discussion:new").length > 0,
      "discussion:new",
    );
    assert.deepEqual(channelsOf("discussion:new"), [
      `private-item-item1-${current}`,
    ]);

    before = current;
    await services.discussions.deleteDiscussion(discussion.id);
    current = await keyOf("a1");
    assert.notEqual(current, before);
    await waitFor(
      () => channelsOf("discussion:deleted").length > 0,
      "discussion:deleted",
    );
    assert.deepEqual(channelsOf("discussion:deleted"), [
      `private-item-item1-${current}`,
    ]);

    // Reopening a closed item: the transition loads the auction, then the
    // key changes as the item's end date is cleared.
    await services.prisma.auctionItem.create({
      data: {
        id: "item-closed",
        auctionId: "a1",
        name: "Jug",
        currencyCode: "EUR",
        creatorId: "owner",
        isPublished: true,
        startingBid: 1,
        endDate: new Date(Date.now() - 60_000),
      },
    });
    before = await keyOf("a1");
    const result = await services.reopen.reopenBidding({
      auctionId: "a1",
      actorId: "owner",
      endDate: new Date(Date.now() + 86_400_000),
      itemIds: ["item-closed"],
    });
    assert.equal(result.reopenedCount, 1);
    current = await keyOf("a1");
    assert.notEqual(current, before);
    assert.deepEqual(
      triggers
        .filter(
          (trigger) =>
            trigger.name === "item:updated" &&
            (trigger.data as { itemId?: string }).itemId === "item-closed",
        )
        .flatMap((trigger) => trigger.channels),
      [`private-item-item-closed-${current}`],
    );
  } finally {
    for (const name of triggerNames) await dropTrigger(name);
  }
});

test("a removal's item updates use the key current at publish time", async () => {
  // carol's bid on item1 from the test above is removed with her.
  const member = await services.prisma.auctionMember.findUniqueOrThrow({
    where: { auctionId_userId: { auctionId: "a1", userId: "carol" } },
  });
  rotateOnTerminate = "a1";
  try {
    await services.members.removeMember(member.id);
  } finally {
    rotateOnTerminate = null;
  }

  // The removal's own key was current when carol's sockets were closed; a
  // second rotation followed before the item updates went out.
  const removalKey = terminations[0]?.keys.a1;
  const current = await keyOf("a1");
  assert.ok(removalKey);
  assert.notEqual(current, removalKey);
  await waitFor(() => channelsOf("item:updated").length > 0, "item:updated");
  assert.deepEqual(channelsOf("item:updated"), [
    `private-item-item1-${current}`,
  ]);
});
