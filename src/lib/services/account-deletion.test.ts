import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import { createServer, type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { applyMigrations } from "@/lib/testing/apply-migrations";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-deletion-"));
const dbFile = path.join(tmpDir, "test.db");
const MINUTE_MS = 60 * 1000;
const minutesFromNow = (minutes: number) =>
  new Date(Date.now() + minutes * MINUTE_MS);

type Services = {
  prisma: typeof import("@/lib/prisma").prisma;
  users: typeof import("@/lib/services/user.service");
  bids: typeof import("@/lib/services/bid.service");
  auctionEnd: typeof import("@/lib/services/auction-end.service");
};
let services: Services;
let server: Server;
const publishedEvents: { name: string; channels: string[] }[] = [];
const previousEnv = process.env;

before(async () => {
  server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      if (request.url?.startsWith("/apps/test-app-id/events")) {
        publishedEvents.push(JSON.parse(body));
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
    users: await import("@/lib/services/user.service"),
    bids: await import("@/lib/services/bid.service"),
    auctionEnd: await import("@/lib/services/auction-end.service"),
  };
  await applyMigrations(prisma);

  await prisma.currency.create({
    data: { code: "EUR", name: "Euro", symbol: "€" },
  });
  await prisma.user.createMany({
    data: ["owner", "alice", "bob", "carol"].map((id) => ({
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
      ...["alice", "bob"].map((userId) => ({
        auctionId: "a1",
        userId,
        role: "BIDDER" as const,
      })),
    ],
  });
});

after(async () => {
  process.env = previousEnv;
  server?.closeAllConnections();
  server?.close();
  await services?.prisma.$disconnect();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function waitFor<T>(read: () => Promise<T | null | undefined>) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const value = await read();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("Timed out waiting for the expected state");
}

async function seedItemWithBids(
  itemId: string,
  endDate: Date,
  bids: { userId: string; amount: number }[],
) {
  const leader = bids.reduce((top, bid) =>
    bid.amount > top.amount ? bid : top,
  );
  await services.prisma.auctionItem.create({
    data: {
      id: itemId,
      name: itemId,
      auctionId: "a1",
      currencyCode: "EUR",
      creatorId: "owner",
      startingBid: 100,
      minBidIncrement: 1,
      currentBid: leader.amount,
      highestBidderId: leader.userId,
      endDate,
      isPublished: true,
    },
  });
  await services.prisma.bid.createMany({
    data: bids.map((bid) => ({ ...bid, auctionItemId: itemId })),
  });
}

async function deleteAccount(userId: string) {
  const result = await services.users.deleteUserAccount(
    userId,
    `${userId}@example.test`,
    { confirmEmail: `${userId}@example.test` },
  );
  assert.equal(result.success, true);
}

function itemState(itemId: string) {
  return services.prisma.auctionItem.findUniqueOrThrow({
    where: { id: itemId },
    select: {
      currentBid: true,
      highestBidderId: true,
      startingBid: true,
      minBidIncrement: true,
      winnerNotified: true,
      winnerNotifiedUserId: true,
    },
  });
}

function waitForItemUpdated(itemId: string) {
  return waitFor(async () =>
    publishedEvents.find(
      (event) =>
        event.name === "item:updated" &&
        event.channels.some((channel) =>
          channel.startsWith(`private-item-${itemId}-`),
        ),
    ),
  );
}

function wonNotifications(itemId: string) {
  return services.prisma.notification.findMany({
    where: { itemId, type: "AUCTION_WON" },
    select: { userId: true },
  });
}

test("the runner-up leads at their own bid when the leader deletes their account", async () => {
  await seedItemWithBids("open", minutesFromNow(60), [
    { userId: "bob", amount: 550 },
    { userId: "alice", amount: 603 },
  ]);

  await deleteAccount("alice");

  const item = await itemState("open");
  assert.equal(item.currentBid, 550);
  assert.equal(item.highestBidderId, "bob");
  assert.equal(
    services.bids.calculateMinBid(
      item.currentBid,
      item.startingBid,
      item.minBidIncrement,
    ),
    551,
  );

  const restored = await waitFor(() =>
    services.prisma.notification.findFirst({
      where: { userId: "bob", itemId: "open", type: "OUTBID" },
    }),
  );
  assert.equal(restored.title, "You're back in the lead!");

  await waitForItemUpdated("open");
});

test("the restored leader is notified as the winner when the item ends", async () => {
  await services.prisma.auctionItem.update({
    where: { id: "open" },
    data: { endDate: minutesFromNow(-1) },
  });

  assert.equal(await services.auctionEnd.processEndedItems(), 1);
  assert.equal(await services.auctionEnd.processEndedItems(), 0);

  const item = await itemState("open");
  assert.equal(item.winnerNotified, true);
  assert.equal(item.winnerNotifiedUserId, "bob");
  assert.deepEqual(await wonNotifications("open"), [{ userId: "bob" }]);
});

test("an ended item keeps its anonymized bid and price but names no winner", async () => {
  await seedItemWithBids("ended", minutesFromNow(-1), [
    { userId: "bob", amount: 200 },
    { userId: "carol", amount: 300 },
  ]);

  await deleteAccount("carol");

  const keptBid = await services.prisma.bid.findFirst({
    where: { auctionItemId: "ended", amount: 300 },
    select: { userId: true },
  });
  assert.deepEqual(keptBid, { userId: null });

  const item = await itemState("ended");
  assert.equal(item.currentBid, 300);
  assert.equal(item.highestBidderId, null);
  await waitForItemUpdated("ended");

  assert.equal(await services.auctionEnd.processEndedItems(), 0);
  assert.deepEqual(await wonNotifications("ended"), []);
  assert.equal((await itemState("ended")).winnerNotified, false);
});
