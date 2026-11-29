import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import { createServer, type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { applyMigrations } from "@/lib/testing/apply-migrations";

/**
 * A user who loses access to an auction has their realtime connections
 * closed after the change commits, so open sockets stop receiving its events.
 * Runs against a throwaway SQLite database and a stand-in realtime server.
 */

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-revocation-"));
const dbFile = path.join(tmpDir, "test.db");

type Services = {
  prisma: typeof import("@/lib/prisma").prisma;
  members: typeof import("@/lib/services/member.service");
  users: typeof import("@/lib/services/user.service");
};
let services: Services;
let server: Server;
let respondWith: 200 | 500 = 200;
const terminated: string[] = [];
const previousEnv = process.env;

before(async () => {
  server = createServer((request, response) => {
    const match =
      /^\/apps\/test-app-id\/users\/([^/]+)\/terminate_connections/.exec(
        request.url ?? "",
      );
    if (request.method === "POST" && match) terminated.push(match[1]);
    response.writeHead(respondWith, { "content-type": "application/json" });
    response.end("{}");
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
  };
  await applyMigrations(prisma);

  await prisma.user.createMany({
    data: ["owner", "alice", "bob", "carol", "dave"].map((id) => ({
      id,
      email: `${id}@example.test`,
      name: id,
    })),
  });
  await prisma.auction.create({
    data: { id: "a1", name: "Auction a1", creatorId: "owner" },
  });
  await prisma.auctionMember.createMany({
    data: [
      { auctionId: "a1", userId: "owner", role: "OWNER" },
      ...["alice", "bob", "carol", "dave"].map((userId) => ({
        auctionId: "a1",
        userId,
        role: "BIDDER" as const,
      })),
    ],
  });
});

beforeEach(() => {
  respondWith = 200;
  terminated.length = 0;
});

after(async () => {
  process.env = previousEnv;
  server?.closeAllConnections();
  server?.close();
  await services?.prisma.$disconnect();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function membership(userId: string) {
  return services.prisma.auctionMember.findUnique({
    where: { auctionId_userId: { auctionId: "a1", userId } },
  });
}

test("removing a member closes that user's realtime connections", async () => {
  const member = await membership("alice");
  assert.ok(member);

  await services.members.removeMember(member.id);

  assert.equal(await membership("alice"), null);
  assert.deepEqual(terminated, ["alice"]);
});

test("leaving an auction closes the user's realtime connections", async () => {
  await services.members.leaveAuction("a1", "bob");

  assert.equal(await membership("bob"), null);
  assert.deepEqual(terminated, ["bob"]);
});

test("a realtime failure does not undo or fail the removal", async () => {
  respondWith = 500;
  const member = await membership("carol");
  assert.ok(member);

  await services.members.removeMember(member.id);

  assert.equal(await membership("carol"), null);
  assert.deepEqual(terminated, ["carol"]);
});

test("deleting an account closes the user's realtime connections", async () => {
  const result = await services.users.deleteUserAccount(
    "dave",
    "dave@example.test",
    { confirmEmail: "dave@example.test" },
  );

  assert.equal(result.success, true);
  assert.equal(await membership("dave"), null);
  assert.deepEqual(terminated, ["dave"]);
});

test("a failed leave closes nothing", async () => {
  await assert.rejects(services.members.leaveAuction("a1", "nobody"));
  assert.deepEqual(terminated, []);
});

async function backInLeadNotifications(userId: string, itemId: string) {
  return services.prisma.notification.count({
    where: { userId, itemId, title: "You're back in the lead!" },
  });
}

test("removing a member tells a bidder they are back in the lead only when the lead moved to them", async () => {
  const { prisma } = services;
  await prisma.currency.upsert({
    where: { code: "EUR" },
    create: { code: "EUR", name: "Euro", symbol: "€" },
    update: {},
  });
  await prisma.user.createMany({
    data: ["erin", "frank"].map((id) => ({
      id,
      email: `${id}@example.test`,
      name: id,
    })),
  });
  await prisma.auctionMember.createMany({
    data: ["erin", "frank"].map((userId) => ({
      auctionId: "a1",
      userId,
      role: "BIDDER" as const,
    })),
  });
  const endDate = new Date(Date.now() + 86_400_000);
  const placeBids = async (id: string, bids: Record<string, number>) => {
    const [leader, amount] = Object.entries(bids).sort((a, b) => b[1] - a[1])[0];
    await prisma.auctionItem.create({
      data: {
        id,
        auctionId: "a1",
        name: id,
        currencyCode: "EUR",
        creatorId: "owner",
        isPublished: true,
        endDate,
        currentBid: amount,
        highestBidderId: leader,
      },
    });
    await prisma.bid.createMany({
      data: Object.entries(bids).map(([userId, bidAmount]) => ({
        auctionItemId: id,
        userId,
        amount: bidAmount,
      })),
    });
  };
  await placeBids("kept-lead", { erin: 10, frank: 20 });
  await placeBids("lost-lead", { erin: 30, frank: 20 });

  const member = await membership("erin");
  assert.ok(member);
  await services.members.removeMember(member.id);

  for (let attempt = 0; attempt < 50; attempt++) {
    if ((await backInLeadNotifications("frank", "lost-lead")) > 0) break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(await backInLeadNotifications("frank", "lost-lead"), 1);
  assert.equal(await backInLeadNotifications("frank", "kept-lead"), 0);
});
