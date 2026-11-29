import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";
import {
  applyMigrations,
  listMigrations,
} from "@/lib/testing/apply-migrations";
import {
  MIGRATIONS_DIR,
  migrateLikeTurso,
  type MigrateRun,
} from "@/lib/testing/v1-22-upgrade-fixture";

/**
 * Auctions created before 20251212135526_add_notifications can still hold
 * the init migration's 'ITEM_CHOICE' bidder visibility, which the Prisma enum
 * no longer lists, so every Prisma read of them fails (P2023). The data
 * migration below turns them into ANONYMOUS auctions.
 *
 * Runs on a local libSQL `file:` database: the schema and the migration are
 * applied the way `npm run db:migrate:turso` does (`executeMultiple`, with
 * the tracking table), and the rows are read through the libSQL Prisma
 * adapter that production uses. The migration is then run again, through
 * libSQL and through the statement splitter the SQLite tests use, to show it
 * changes nothing the second time.
 */

const MIGRATION = "20261129120000_migrate_item_choice_bidder_visibility";
const MIGRATION_SQL = fs.readFileSync(
  path.join(MIGRATIONS_DIR, MIGRATION, "migration.sql"),
  "utf-8",
);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-item-choice-"));
const dbUrl = `file:${path.join(tmpDir, "test.db").replace(/\\/g, "/")}`;

/** The stored mode of each seeded auction, before the migration. */
const SEEDED_MODES: Record<string, string> = {
  "legacy-bids": "ITEM_CHOICE",
  "legacy-empty": "ITEM_CHOICE",
  visible: "VISIBLE",
  anonymous: "ANONYMOUS",
  "per-bid": "PER_BID",
};

let migrator: Client;
let prisma: PrismaClient;
let bidService: typeof import("@/lib/services/bid.service");
let auctionsBefore: Record<string, unknown>[];
let bidsBefore: Record<string, unknown>[];
let firstRun: MigrateRun;

async function rows(sql: string): Promise<Record<string, unknown>[]> {
  const result = await migrator.execute(sql);
  return result.rows.map((row) =>
    Object.fromEntries(result.columns.map((name, i) => [name, row[i]])),
  );
}

const auctionRows = () => rows(`SELECT * FROM "auctions" ORDER BY "id"`);
const bidRows = () => rows(`SELECT * FROM "bids" ORDER BY "id"`);

function withMode(
  auctions: Record<string, unknown>[],
  modes: Record<string, string>,
) {
  return auctions.map((auction) => ({
    ...auction,
    bidderVisibility: modes[auction.id as string],
  }));
}

const MIGRATED_MODES: Record<string, string> = {
  ...SEEDED_MODES,
  "legacy-bids": "ANONYMOUS",
  "legacy-empty": "ANONYMOUS",
};

before(async () => {
  process.env.DATABASE_URL = dbUrl;
  migrator = createClient({ url: dbUrl });
  prisma = new PrismaClient({ adapter: new PrismaLibSql({ url: dbUrl }) });
  // The services read through this client (see @/lib/prisma).
  (globalThis as unknown as { prisma?: unknown }).prisma = prisma;
  bidService = await import("@/lib/services/bid.service");

  // A database at the previous release: every migration but this one.
  const migrations = listMigrations();
  assert.ok(migrations.includes(MIGRATION), "ITEM_CHOICE migration missing");
  await migrateLikeTurso(
    migrator,
    migrations.filter((name) => name !== MIGRATION),
  );

  await prisma.currency.create({
    data: { code: "EUR", name: "Euro", symbol: "€" },
  });
  await prisma.user.createMany({
    data: ["owner", "dora", "erin"].map((id) => ({
      id,
      email: `${id}@example.test`,
      name: id,
    })),
  });
  for (const id of Object.keys(SEEDED_MODES)) {
    await prisma.auction.create({
      data: { id, name: id, creatorId: "owner" },
    });
    await prisma.auctionMember.createMany({
      data: [
        { auctionId: id, userId: "owner", role: "OWNER" },
        { auctionId: id, userId: "dora", role: "BIDDER" },
        { auctionId: id, userId: "erin", role: "BIDDER" },
      ],
    });
  }
  for (const auctionId of ["legacy-bids", "per-bid", "visible"]) {
    const itemId = `${auctionId}-item`;
    await prisma.auctionItem.create({
      data: {
        id: itemId,
        name: itemId,
        auctionId,
        currencyCode: "EUR",
        creatorId: "owner",
        startingBid: 1,
        isPublished: true,
        currentBid: 20,
        highestBidderId: "erin",
      },
    });
    await prisma.bid.createMany({
      data: [
        {
          id: `${itemId}-dora`,
          auctionItemId: itemId,
          userId: "dora",
          amount: 10,
          normalizedAmount: 10,
        },
        {
          id: `${itemId}-erin`,
          auctionItemId: itemId,
          userId: "erin",
          amount: 20,
          normalizedAmount: 20,
          isAnonymous: auctionId === "per-bid",
        },
      ],
    });
  }

  // The legacy value cannot be written through Prisma.
  for (const [id, mode] of Object.entries(SEEDED_MODES)) {
    await migrator.execute({
      sql: `UPDATE "auctions" SET "bidderVisibility" = ? WHERE "id" = ?`,
      args: [mode, id],
    });
  }
  auctionsBefore = await auctionRows();
  bidsBefore = await bidRows();
  assert.deepEqual(
    Object.fromEntries(
      auctionsBefore.map((row) => [row.id, row.bidderVisibility]),
    ),
    SEEDED_MODES,
  );

  // The reported failure: Prisma cannot read a legacy auction.
  await assert.rejects(
    prisma.auction.findMany(),
    (error: unknown) =>
      (error as { code?: string }).code === "P2023" &&
      String((error as Error).message).includes("ITEM_CHOICE"),
  );
  await assert.rejects(bidService.getUserBidItems("dora"), {
    code: "P2023",
  });

  firstRun = await migrateLikeTurso(migrator);
});

after(async () => {
  await prisma?.$disconnect();
  migrator?.close();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch (err) {
    // A local @libsql/client database file can stay open on Windows.
    if ((err as NodeJS.ErrnoException).code !== "EBUSY") throw err;
  }
});

test("the migration is plain data SQL with no transaction of its own", () => {
  assert.doesNotMatch(MIGRATION_SQL, /\b(BEGIN|COMMIT|PRAGMA)\b/i);
  assert.match(
    MIGRATION_SQL,
    /UPDATE "auctions"\s+SET "bidderVisibility" = 'ANONYMOUS'\s+WHERE "bidderVisibility" = 'ITEM_CHOICE';/,
  );
});

test("the Turso migrator applies only the new migration", () => {
  assert.deepEqual(firstRun.applied, [MIGRATION]);
  assert.deepEqual(
    firstRun.skipped,
    listMigrations().filter((name) => name !== MIGRATION),
  );
});

test("ITEM_CHOICE auctions become ANONYMOUS and the others keep their mode", async () => {
  const after = await auctionRows();
  // Only the mode changes: names, dates and updatedAt stay as they were.
  assert.deepEqual(after, withMode(auctionsBefore, MIGRATED_MODES));
  const left = await rows(
    `SELECT COUNT(*) AS "n" FROM "auctions" WHERE "bidderVisibility" = 'ITEM_CHOICE'`,
  );
  assert.equal(Number(left[0].n), 0);
});

test("bids are left untouched", async () => {
  assert.deepEqual(await bidRows(), bidsBefore);
});

test("Prisma reads the migrated auctions again", async () => {
  const auctions = await prisma.auction.findMany({
    select: { id: true, bidderVisibility: true },
    orderBy: { id: "asc" },
  });
  assert.deepEqual(
    Object.fromEntries(auctions.map((a) => [a.id, a.bidderVisibility])),
    MIGRATED_MODES,
  );

  const item = await prisma.auctionItem.findUnique({
    where: { id: "legacy-bids-item" },
    include: { auction: true, bids: { orderBy: { amount: "asc" } } },
  });
  assert.equal(item?.auction.bidderVisibility, "ANONYMOUS");
  assert.deepEqual(
    item?.bids.map((bid) => [bid.userId, bid.amount, bid.isAnonymous]),
    [
      ["dora", 10, false],
      ["erin", 20, false],
    ],
  );

  // The dashboard reader, which failed for anyone who bid on such an item.
  const doraItems = await bidService.getUserBidItems("dora");
  assert.deepEqual(doraItems.map((row) => row.id).sort(), [
    "legacy-bids-item",
    "per-bid-item",
    "visible-item",
  ]);
});

test("running the migration again changes nothing", async () => {
  const migrated = await auctionRows();

  const secondRun = await migrateLikeTurso(migrator);
  assert.deepEqual(secondRun.applied, []);

  // Run by hand, as a self-hosted owner might, through libSQL and through
  // the statement-by-statement path the SQLite tests use.
  await migrator.executeMultiple(MIGRATION_SQL);
  await applyMigrations(prisma, [MIGRATION]);

  assert.deepEqual(await auctionRows(), migrated);
  assert.deepEqual(await bidRows(), bidsBefore);
});
