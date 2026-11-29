import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";
import { applyMigrations, listMigrations } from "./apply-migrations";
import { migrateLikeTurso } from "./v1-22-upgrade-fixture";
import { CHANNEL_KEY_PATTERN } from "@/lib/realtime/events";

/**
 * The migration that adds `auctions.channelKey` rebuilds the auctions table.
 * On a database with data it must give every existing auction its own key
 * and keep every row that references an auction, both the way
 * `npm run db:migrate:turso` applies it (libSQL, whole script) and the way
 * the test helper applies it (Prisma, one statement at a time). A client
 * built before the column (v1.24.0, during the deploy or after a rollback)
 * must still be able to create auctions, so the column has a SQL default.
 */

const MIGRATION = "20261129180000_add_auction_channel_key";
const before = listMigrations().filter((name) => name < MIGRATION);
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-channel-key-"));
const clients: Client[] = [];
const prismaClients: PrismaClient[] = [];

after(async () => {
  for (const client of clients) client.close();
  for (const prisma of prismaClients) await prisma.$disconnect();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch (err) {
    // Windows keeps local libSQL files open after close().
    if ((err as NodeJS.ErrnoException).code !== "EBUSY") throw err;
  }
});

const SEED = [
  `INSERT INTO "users" ("id", "email", "createdAt", "updatedAt") VALUES
     ('u1', 'u1@example.test', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'),
     ('u2', 'u2@example.test', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
  `INSERT INTO "currencies" ("code", "name", "symbol") VALUES ('EUR', 'Euro', '€')`,
  `INSERT INTO "auctions" ("id", "name", "creatorId", "inviteToken", "createdAt", "updatedAt") VALUES
     ('a1', 'One', 'u1', 'invite-1', '2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z'),
     ('a2', 'Two', 'u1', NULL, '2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z'),
     ('a3', 'Three', 'u2', NULL, '2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z')`,
  `INSERT INTO "auction_members" ("id", "auctionId", "userId", "role") VALUES
     ('m1', 'a1', 'u1', 'OWNER'), ('m2', 'a1', 'u2', 'BIDDER'),
     ('m3', 'a2', 'u1', 'OWNER'), ('m4', 'a3', 'u2', 'OWNER')`,
  `INSERT INTO "auction_items" ("id", "auctionId", "name", "currencyCode", "isPublished", "creatorId", "createdAt", "updatedAt") VALUES
     ('i1', 'a1', 'Vase', 'EUR', 1, 'u1', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
  `INSERT INTO "bids" ("id", "auctionItemId", "userId", "amount") VALUES ('b1', 'i1', 'u2', 5)`,
  `INSERT INTO "auction_leaves" ("id", "auctionId", "userId") VALUES ('l1', 'a2', 'u2')`,
];

const COUNTS = `SELECT
  (SELECT count(*) FROM "auctions") AS auctions,
  (SELECT count(*) FROM "auction_members") AS members,
  (SELECT count(*) FROM "auction_items") AS items,
  (SELECT count(*) FROM "bids") AS bids,
  (SELECT count(*) FROM "auction_leaves") AS leaves`;

type Row = Record<string, unknown>;

/**
 * The INSERT a v1.24.0 client sends for a new auction: every column it knows,
 * none of them channelKey.
 */
const OLD_CLIENT_INSERTS = ["old1", "old2"].map(
  (id) => `INSERT INTO "auctions" ("id", "name", "description", "joinMode",
     "memberCanInvite", "inviteToken", "bidderVisibility", "endDate",
     "itemEndMode", "thumbnailUrl", "defaultItemsEditableByAdmin",
     "defaultAntiSnipe", "defaultAntiSnipeThreshold",
     "defaultAntiSnipeExtension", "createdAt", "updatedAt", "creatorId")
   VALUES ('${id}', 'Created by v1.24.0', NULL, 'INVITE_ONLY', false, NULL,
     'VISIBLE', NULL, 'CUSTOM', NULL, false, false, 300, 300,
     '2026-11-30T00:00:00.000Z', '2026-11-30T00:00:00.000Z', 'u1')`,
);
const OLD_CLIENT_KEYS = `SELECT "channelKey" FROM "auctions" ORDER BY "id"`;

/** Every auction, old-client ones included, has its own valid key. */
function assertDistinctKeys(rows: Row[], count: number) {
  const keys = rows.map((row) => row.channelKey as string);
  assert.equal(keys.length, count);
  for (const key of keys) assert.match(key, CHANNEL_KEY_PATTERN);
  assert.equal(new Set(keys).size, keys.length, "every auction has its own");
}

function assertMigrated(
  auctions: Row[],
  counts: Row,
  foreignKeyProblems: Row[],
  indexes: Row[],
) {
  assert.deepEqual(
    auctions.map((row) => [
      row.id,
      row.inviteToken,
      // Prisma's raw queries return DATETIME columns as dates.
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : row.updatedAt,
    ]),
    [
      ["a1", "invite-1", "2026-01-02T00:00:00.000Z"],
      ["a2", null, "2026-01-02T00:00:00.000Z"],
      ["a3", null, "2026-01-02T00:00:00.000Z"],
    ],
  );
  const keys = auctions.map((row) => row.channelKey as string);
  for (const key of keys) assert.match(key, /^[0-9a-f]{32}$/);
  assert.equal(new Set(keys).size, keys.length, "every auction has its own");

  assert.deepEqual(
    Object.fromEntries(
      Object.entries(counts).map(([name, value]) => [name, Number(value)]),
    ),
    { auctions: 3, members: 4, items: 1, bids: 1, leaves: 1 },
  );
  assert.deepEqual(foreignKeyProblems, []);
  const indexNames = indexes.map((row) => row.name);
  assert.ok(indexNames.includes("auctions_channelKey_key"));
  assert.ok(indexNames.includes("auctions_inviteToken_key"));
}

test("libSQL (Turso): existing auctions get unique keys and keep their rows", async () => {
  const url = `file:${path.join(tmpDir, "turso.db").replace(/\\/g, "/")}`;
  const client = createClient({ url });
  clients.push(client);

  await migrateLikeTurso(client, before);
  await client.executeMultiple(SEED.join(";\n") + ";");
  const firstRun = await migrateLikeTurso(client);
  assert.deepEqual(
    firstRun.applied,
    listMigrations().filter((name) => name >= MIGRATION),
  );
  const secondRun = await migrateLikeTurso(client);
  assert.deepEqual(secondRun.applied, []);

  const auctions = await client.execute(
    `SELECT "id", "inviteToken", "updatedAt", "channelKey" FROM "auctions" ORDER BY "id"`,
  );
  const counts = await client.execute(COUNTS);
  const fk = await client.execute("PRAGMA foreign_key_check");
  const indexes = await client.execute(`PRAGMA index_list("auctions")`);
  assertMigrated(auctions.rows, counts.rows[0], fk.rows, indexes.rows);

  // A v1.24.0 client inserts without channelKey: the SQL default fills it.
  for (const insert of OLD_CLIENT_INSERTS) await client.execute(insert);
  const old = await client.execute(
    `SELECT "channelKey" FROM "auctions" WHERE "id" LIKE 'old%' ORDER BY "id"`,
  );
  for (const row of old.rows) {
    assert.match(row.channelKey as string, /^[0-9a-f]{32}$/);
  }

  // The current Prisma client, given no key, gets the default back too.
  const prisma = new PrismaClient({ adapter: new PrismaLibSql({ url }) });
  prismaClients.push(prisma);
  const created = await prisma.auction.create({
    data: { id: "a4", name: "Four", creatorId: "u1" },
    select: { channelKey: true },
  });
  assert.match(created.channelKey, CHANNEL_KEY_PATTERN);
  assert.equal(
    (
      await prisma.auction.findUniqueOrThrow({
        where: { id: "a4" },
        select: { channelKey: true },
      })
    ).channelKey,
    created.channelKey,
  );

  assertDistinctKeys((await client.execute(OLD_CLIENT_KEYS)).rows, 6);
});

test("Prisma, one statement at a time: the same result", async () => {
  const url = `file:${path.join(tmpDir, "prisma.db").replace(/\\/g, "/")}`;
  const prisma = new PrismaClient({ adapter: new PrismaLibSql({ url }) });
  prismaClients.push(prisma);

  await applyMigrations(prisma, before);
  for (const statement of SEED) await prisma.$executeRawUnsafe(statement);
  await applyMigrations(
    prisma,
    listMigrations().filter((name) => name >= MIGRATION),
  );

  const auctions = await prisma.$queryRawUnsafe<Row[]>(
    `SELECT "id", "inviteToken", "updatedAt", "channelKey" FROM "auctions" ORDER BY "id"`,
  );
  const [counts] = await prisma.$queryRawUnsafe<Row[]>(COUNTS);
  const fk = await prisma.$queryRawUnsafe<Row[]>("PRAGMA foreign_key_check");
  const indexes = await prisma.$queryRawUnsafe<Row[]>(
    `PRAGMA index_list("auctions")`,
  );
  assertMigrated(auctions, counts, fk, indexes);

  for (const insert of OLD_CLIENT_INSERTS) {
    await prisma.$executeRawUnsafe(insert);
  }
  assertDistinctKeys(await prisma.$queryRawUnsafe<Row[]>(OLD_CLIENT_KEYS), 5);
});
