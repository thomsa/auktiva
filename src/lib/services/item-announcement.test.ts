import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createServer, type Server } from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import {
  applyMigrations,
  listMigrations,
} from "@/lib/testing/apply-migrations";

/**
 * New item announcements: e-mails, in-app notifications and the
 * `item:created` event on the private auction channel go out once, when an
 * item is first published, and never for a draft.
 *
 * Runs the item service against a throwaway SQLite database built from the
 * checked-in migrations. E-mail goes to a local SMTP stub that drops every
 * connection (`sendEmail` still writes its `EmailLog` row), and realtime
 * events go to a local stub of the Soketi HTTP API that records them.
 * Background publishes are collected through Vercel's request context so
 * each test can wait for them.
 */

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-announce-"));
const dbFile = path.join(tmpDir, "test.db");

type Services = {
  prisma: typeof import("@/lib/prisma").prisma;
  items: typeof import("@/lib/services/item.service");
};
let services: Services;
let smtpStub: net.Server;
let realtimeStub: Server;

type RecordedEvent = { name: string; channels: string[]; data: unknown };
const events: RecordedEvent[] = [];

const REQUEST_CONTEXT = Symbol.for("@vercel/request-context");
const backgroundWork: Promise<unknown>[] = [];

// The SMTP stub holds each connection until `smtpGate` settles, so a test
// can keep announcements in flight and count them.
let smtpGate: Promise<void> = Promise.resolve();
let openSmtp = 0;
let peakSmtp = 0;

const AUCTION = "auction";
const CHANNEL_KEY = "0123456789abcdef0123456789abcdef";
const AUCTION_CHANNEL = `private-auction-${AUCTION}-${CHANNEL_KEY}`;
const CREATOR = "owner";
const MEMBERS = ["alice", "bob"];

before(async () => {
  smtpStub = net.createServer((socket) => {
    openSmtp++;
    peakSmtp = Math.max(peakSmtp, openSmtp);
    socket.on("close", () => openSmtp--);
    void smtpGate.then(() => socket.destroy());
  });
  await new Promise<void>((resolve) =>
    smtpStub.listen(0, "127.0.0.1", resolve),
  );
  const smtpPort = (smtpStub.address() as net.AddressInfo).port;

  realtimeStub = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      const parsed = JSON.parse(body) as {
        name: string;
        channels?: string[];
        channel?: string;
        data: string;
      };
      events.push({
        name: parsed.name,
        channels: parsed.channels ?? (parsed.channel ? [parsed.channel] : []),
        data: JSON.parse(parsed.data),
      });
      response.writeHead(200, { "content-type": "application/json" });
      response.end("{}");
    });
  });
  await new Promise<void>((resolve) =>
    realtimeStub.listen(0, "127.0.0.1", resolve),
  );
  const realtimePort = (realtimeStub.address() as net.AddressInfo).port;

  process.env.DATABASE_URL = `file:${dbFile.replace(/\\/g, "/")}`;
  process.env.EMAIL_PROVIDER = "smtp";
  process.env.SMTP_HOST = "127.0.0.1";
  process.env.SMTP_PORT = String(smtpPort);
  delete process.env.SMTP_USER;
  Object.assign(process.env, {
    NEXT_PUBLIC_REALTIME_DRIVER: "soketi",
    NEXT_PUBLIC_SOKETI_APP_KEY: "test-app-key",
    NEXT_PUBLIC_SOKETI_PORT: String(realtimePort),
    NEXT_PUBLIC_SOKETI_USE_TLS: "false",
    SOKETI_HOST: "127.0.0.1",
    SOKETI_PORT: String(realtimePort),
    SOKETI_USE_TLS: "false",
    SOKETI_APP_ID: "test-app-id",
    SOKETI_APP_SECRET: "test-app-secret",
  });

  (globalThis as Record<symbol, unknown>)[REQUEST_CONTEXT] = {
    get: () => ({
      waitUntil: (promise: Promise<unknown>) => backgroundWork.push(promise),
    }),
  };

  const { prisma } = await import("@/lib/prisma");
  const items = await import("@/lib/services/item.service");
  services = { prisma, items };
  await applyMigrations(prisma);

  await prisma.currency.create({
    data: { code: "EUR", name: "Euro", symbol: "€" },
  });
  await prisma.user.createMany({
    data: [CREATOR, ...MEMBERS, "outsider"].map((id) => ({
      id,
      email: `${id}@example.test`,
      name: id,
    })),
  });
  await prisma.auction.create({
    data: {
      id: AUCTION,
      name: "Spring Gala",
      creatorId: CREATOR,
      channelKey: CHANNEL_KEY,
    },
  });
  await prisma.auctionMember.createMany({
    data: [
      { auctionId: AUCTION, userId: CREATOR, role: "OWNER" },
      ...MEMBERS.map((userId) => ({
        auctionId: AUCTION,
        userId,
        role: "BIDDER" as const,
      })),
    ],
  });
});

beforeEach(async () => {
  await settle();
  events.length = 0;
});

after(async () => {
  await settle();
  delete (globalThis as Record<symbol, unknown>)[REQUEST_CONTEXT];
  await services?.prisma.$disconnect();
  await new Promise<void>((resolve) => smtpStub.close(() => resolve()));
  realtimeStub.closeAllConnections();
  await new Promise<void>((resolve) => realtimeStub.close(() => resolve()));
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "EBUSY") throw err;
  }
});

/** Waits for every background publish started so far. */
async function settle() {
  while (backgroundWork.length > 0) {
    await Promise.all(backgroundWork.splice(0));
  }
}

let itemCount = 0;

async function createItem(isPublished: boolean, name = `Item ${++itemCount}`) {
  const item = await services.items.createItem(AUCTION, CREATOR, {
    name,
    description: `Secret details of ${name}`,
    currencyCode: "EUR",
    isPublished,
  });
  return item.id;
}

/** What members were told about one item, after background work settles. */
async function announcements(itemId: string) {
  await settle();
  const { prisma } = services;
  const notifications = await prisma.notification.findMany({
    where: { itemId, type: "NEW_ITEM" },
    select: { userId: true },
    orderBy: { userId: "asc" },
  });
  const emails = await prisma.emailLog.findMany({
    where: { type: "NEW_ITEM", metadata: { contains: `"itemId":"${itemId}"` } },
    select: { toEmail: true },
    orderBy: { toEmail: "asc" },
  });
  const itemEvents = events.filter(
    (event) => (event.data as { itemId?: string }).itemId === itemId,
  );
  return {
    notified: notifications.map((n) => n.userId),
    emailed: emails.map((e) => e.toEmail),
    created: itemEvents.filter(
      (event) =>
        event.name === "item:created" &&
        event.channels.includes(AUCTION_CHANNEL),
    ).length,
    auctionChannelEvents: itemEvents.filter((event) =>
      event.channels.includes(AUCTION_CHANNEL),
    ).length,
  };
}

const ONCE = {
  notified: MEMBERS,
  emailed: MEMBERS.map((id) => `${id}@example.test`),
  created: 1,
  auctionChannelEvents: 1,
};
const NOTHING = {
  notified: [],
  emailed: [],
  created: 0,
  auctionChannelEvents: 0,
};

async function publishUpdate(itemId: string, isPublished: boolean) {
  return services.items.updateItem(itemId, { isPublished }, false, CREATOR);
}

test("creating a draft sends nothing", async () => {
  const id = await createItem(false);
  assert.deepEqual(await announcements(id), NOTHING);
  // No other event mentions the draft either.
  assert.equal(
    events.filter((e) => (e.data as { itemId?: string }).itemId === id).length,
    0,
  );
  const item = await services.prisma.auctionItem.findUniqueOrThrow({
    where: { id },
  });
  assert.equal(item.announcedAt, null);
});

test("creating a published item announces it once to members other than the creator", async () => {
  const id = await createItem(true, "Vase");
  assert.deepEqual(await announcements(id), ONCE);
  const created = events.find((e) => e.name === "item:created");
  assert.deepEqual(
    {
      itemId: (created?.data as { itemId: string }).itemId,
      name: (created?.data as { name: string }).name,
    },
    { itemId: id, name: "Vase" },
  );
  const item = await services.prisma.auctionItem.findUniqueOrThrow({
    where: { id },
  });
  assert.ok(item.announcedAt);
});

test("the announcement links the item's first image by its public URL", async () => {
  const id = await createItem(false, "Lamp");
  await services.prisma.auctionItemImage.create({
    data: { auctionItemId: id, url: `${id}/lamp.jpg`, order: 0 },
  });
  await publishUpdate(id, true);
  await settle();

  const expected = `/api/uploads/images/${id}/lamp.jpg`;
  const notifications = await services.prisma.notification.findMany({
    where: { itemId: id, type: "NEW_ITEM" },
    select: { imageUrl: true },
  });
  assert.deepEqual(
    notifications.map((n) => n.imageUrl),
    MEMBERS.map(() => expected),
  );
  const created = events.find(
    (e) =>
      e.name === "item:created" && (e.data as { itemId: string }).itemId === id,
  );
  assert.equal(
    (created?.data as { thumbnailUrl: string | null }).thumbnailUrl,
    expected,
  );
});

test("editing a draft sends nothing; publishing it announces it once", async () => {
  const id = await createItem(false);
  await services.items.updateItem(
    id,
    { name: "Renamed draft", description: "Still private" },
    false,
    CREATOR,
  );
  assert.deepEqual(await announcements(id), NOTHING);

  await publishUpdate(id, true);
  assert.deepEqual(await announcements(id), ONCE);
  const notification = await services.prisma.notification.findFirst({
    where: { itemId: id, type: "NEW_ITEM" },
  });
  assert.equal(notification?.title, "Renamed draft");
});

test("publishing an already published item again sends nothing more", async () => {
  const id = await createItem(false);
  await publishUpdate(id, true);
  await publishUpdate(id, true);
  await services.items.updateItem(id, { name: "Edited" }, false, CREATOR);
  assert.deepEqual(await announcements(id), ONCE);
});

test("concurrent publish requests announce the item once", async () => {
  const id = await createItem(false);
  await Promise.all([
    publishUpdate(id, true),
    publishUpdate(id, true),
    publishUpdate(id, true),
  ]);
  assert.deepEqual(await announcements(id), ONCE);

  const other = await createItem(false);
  await services.prisma.auctionItem.update({
    where: { id: other },
    data: { isPublished: true },
  });
  const results = await Promise.all([
    services.items.announceItemIfFirstPublished(other),
    services.items.announceItemIfFirstPublished(other),
  ]);
  assert.deepEqual(results.sort(), [false, true]);
  assert.deepEqual(await announcements(other), ONCE);
});

test("unpublishing and publishing again does not announce the item again", async () => {
  const id = await createItem(true);
  await publishUpdate(id, false);
  await services.items.updateItem(
    id,
    { description: "Edited while unpublished" },
    false,
    CREATOR,
  );
  await publishUpdate(id, true);
  assert.deepEqual(await announcements(id), ONCE);
});

test("a draft is never announced, even when asked directly", async () => {
  const id = await createItem(false);
  assert.equal(await services.items.announceItemIfFirstPublished(id), false);
  assert.equal(
    await services.items.announceItemIfFirstPublished("missing-item"),
    false,
  );
  assert.deepEqual(await announcements(id), NOTHING);
});

test("bulk publish announces each newly published item once", async () => {
  const draftA = await createItem(false);
  const draftB = await createItem(false);
  const published = await createItem(true);
  const untouched = await createItem(false);

  const result = await services.items.bulkUpdateItems(
    [draftA, draftB, published],
    CREATOR,
    { isPublished: true },
  );
  assert.equal(result.updated, 3);
  assert.deepEqual(await announcements(draftA), ONCE);
  assert.deepEqual(await announcements(draftB), ONCE);
  assert.deepEqual(await announcements(published), ONCE);
  assert.deepEqual(await announcements(untouched), NOTHING);

  // Running it again, or unpublishing and republishing, sends nothing more.
  await services.items.bulkUpdateItems([draftA, draftB], CREATOR, {
    isPublished: false,
  });
  await services.items.bulkUpdateItems([draftA, draftB], CREATOR, {
    isPublished: true,
  });
  assert.deepEqual(await announcements(draftA), ONCE);
  assert.deepEqual(await announcements(draftB), ONCE);
});

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(condition: () => boolean, what: string) {
  const deadline = Date.now() + 5000;
  while (!condition()) {
    if (Date.now() > deadline) assert.fail(`Timed out waiting for ${what}`);
    await delay(10);
  }
}

test("bulk publish returns before the announcements, which run a few at a time", async () => {
  const { BULK_ANNOUNCE_CONCURRENCY } = services.items;
  const ids: string[] = [];
  for (let i = 0; i < BULK_ANNOUNCE_CONCURRENCY + 3; i++) {
    ids.push(await createItem(false));
  }

  let release!: () => void;
  smtpGate = new Promise<void>((resolve) => (release = resolve));
  peakSmtp = 0;
  try {
    // While mail is held the announcements cannot finish, so the request
    // only returns in time if it does not wait for them.
    const result = await Promise.race([
      services.items.bulkUpdateItems(ids, CREATOR, { isPublished: true }),
      delay(3000).then(() => assert.fail("bulk publish waited for mail")),
    ]);
    assert.equal(result.updated, ids.length);
    assert.equal(
      await services.prisma.notification.count({
        where: { itemId: { in: ids }, type: "NEW_ITEM" },
      }),
      0,
    );

    // Each announcement sends one e-mail at a time, so open SMTP
    // connections count the announcements in flight.
    await waitFor(
      () => openSmtp === BULK_ANNOUNCE_CONCURRENCY,
      "the announcement pool to fill",
    );
    await delay(200);
    assert.equal(peakSmtp, BULK_ANNOUNCE_CONCURRENCY);
  } finally {
    release();
    smtpGate = Promise.resolve();
  }

  for (const id of ids) {
    assert.deepEqual(await announcements(id), ONCE);
  }
  assert.ok(peakSmtp <= BULK_ANNOUNCE_CONCURRENCY);
});

test("background announcements stay bounded and survive a failing item", async () => {
  const { announceItemsInBackground, BULK_ANNOUNCE_CONCURRENCY } =
    services.items;
  const ids = Array.from({ length: 10 }, (_, i) => `item-${i}`);
  const done: string[] = [];
  let running = 0;
  let peak = 0;

  announceItemsInBackground(ids, async (id) => {
    running++;
    peak = Math.max(peak, running);
    try {
      await delay(5);
      if (id === "item-2") throw new Error("mail provider down");
      done.push(id);
    } finally {
      running--;
    }
  });
  announceItemsInBackground(["sync-throw"], () => {
    throw new Error("thrown before a promise");
  });
  // An empty batch schedules nothing.
  const before = backgroundWork.length;
  announceItemsInBackground([]);
  assert.equal(backgroundWork.length, before);

  // settle() rejects if any background work does.
  await settle();
  assert.equal(peak, BULK_ANNOUNCE_CONCURRENCY);
  assert.deepEqual(done.sort(), ids.filter((id) => id !== "item-2").sort());
});

test("an item unpublished right after the claim is not announced until published again", async () => {
  const id = await createItem(false);
  await services.prisma.auctionItem.update({
    where: { id },
    data: { isPublished: true },
  });
  // Unpublishes the item in the same statement that claims it, so the
  // announcement reads it back unpublished.
  await services.prisma.$executeRawUnsafe(`
    CREATE TRIGGER "unpublish_on_claim" AFTER UPDATE OF "announcedAt" ON "auction_items"
    WHEN NEW."announcedAt" IS NOT NULL AND NEW."id" = '${id}'
    BEGIN
      UPDATE "auction_items" SET "isPublished" = 0 WHERE "id" = NEW."id";
    END
  `);
  try {
    assert.equal(await services.items.announceItemIfFirstPublished(id), false);
  } finally {
    await services.prisma.$executeRawUnsafe(
      `DROP TRIGGER "unpublish_on_claim"`,
    );
  }
  assert.deepEqual(await announcements(id), NOTHING);
  const item = await services.prisma.auctionItem.findUniqueOrThrow({
    where: { id },
  });
  assert.equal(item.isPublished, false);
  assert.equal(item.announcedAt, null);

  await publishUpdate(id, true);
  assert.deepEqual(await announcements(id), ONCE);
});

test("bulk edits of drafts send nothing", async () => {
  const draft = await createItem(false);
  await services.items.bulkUpdateItems([draft], CREATOR, {
    startingBid: 5,
    discussionsEnabled: false,
  });
  await services.items.bulkUpdateItems([draft], CREATOR, {
    isPublished: false,
  });
  assert.deepEqual(await announcements(draft), NOTHING);
});

test("the migration marks existing items, drafts included, as announced", async () => {
  const migrationDb = path.join(tmpDir, "migration.db");
  const client = createClient({
    url: `file:${migrationDb.replace(/\\/g, "/")}`,
  });
  try {
    const migrations = listMigrations();
    const index = migrations.findIndex((name) =>
      name.endsWith("_add_item_announced_at"),
    );
    assert.ok(index >= 0);
    const last = migrations[index];
    const run = (name: string) =>
      client.executeMultiple(
        fs.readFileSync(
          path.join(
            process.cwd(),
            "prisma",
            "migrations",
            name,
            "migration.sql",
          ),
          "utf8",
        ),
      );
    for (const name of migrations.slice(0, index)) await run(name);

    await client.executeMultiple(`
      INSERT INTO "users" ("id", "email", "createdAt", "updatedAt")
        VALUES ('u', 'u@example.test', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');
      INSERT INTO "currencies" ("code", "name", "symbol") VALUES ('EUR', 'Euro', '€');
      INSERT INTO "auctions" ("id", "name", "creatorId", "createdAt", "updatedAt")
        VALUES ('a', 'A', 'u', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');
      INSERT INTO "auction_items" ("id", "auctionId", "name", "currencyCode", "isPublished", "creatorId", "createdAt", "updatedAt")
        VALUES
          ('draft', 'a', 'Draft', 'EUR', 0, 'u', '2026-02-01T00:00:00.000Z', '2026-02-01T00:00:00.000Z'),
          ('live', 'a', 'Live', 'EUR', 1, 'u', '2026-03-01T00:00:00.000Z', '2026-03-01T00:00:00.000Z');
    `);
    await run(last);
    // Running the backfill again changes nothing.
    await client.execute(
      `UPDATE "auction_items" SET "announcedAt" = "createdAt" WHERE "announcedAt" IS NULL`,
    );

    const rows = await client.execute(
      `SELECT "id", "announcedAt" FROM "auction_items" ORDER BY "id"`,
    );
    assert.deepEqual(
      rows.rows.map((row) => [row.id, row.announcedAt]),
      [
        ["draft", "2026-02-01T00:00:00.000Z"],
        ["live", "2026-03-01T00:00:00.000Z"],
      ],
    );
  } finally {
    client.close();
  }
});
