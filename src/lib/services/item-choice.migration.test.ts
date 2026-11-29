import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";
import { CHANNEL_KEY_PATTERN } from "@/lib/realtime/events";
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
 * It ships with the two migrations that follow v1.24.0 and runs after the
 * one that rebuilds the auctions table. So each database here starts at
 * v1.24.0 with ITEM_CHOICE auctions and gets all three: once the way
 * `npm run db:migrate:turso` applies them (libSQL `executeMultiple`, with
 * its tracking table) and once with `prisma migrate deploy` on SQLite.
 * Either way the legacy auctions end up ANONYMOUS with their own channel
 * key, and every other row survives the rebuild. The rows are then read
 * through the libSQL Prisma adapter that production uses, and the migration
 * is run again, through libSQL and through the statement splitter the SQLite
 * tests use, to show it changes nothing the second time.
 */

const MIGRATION = "20261129190000_migrate_item_choice_bidder_visibility";
/** The migrations after v1.24.0, in the order they must apply. */
const AFTER_V1_24 = [
  "20261129120000_add_item_announced_at",
  "20261129180000_add_auction_channel_key",
  MIGRATION,
];
const MIGRATION_SQL = fs.readFileSync(
  path.join(MIGRATIONS_DIR, MIGRATION, "migration.sql"),
  "utf-8",
);

/** The migration folders v1.24.0 shipped. */
const V1_24 = listMigrations().filter((name) => name < AFTER_V1_24[0]);
/** What an upgrade from v1.24.0 applies: AFTER_V1_24, then any later ones. */
const UPGRADE = listMigrations().filter((name) => !V1_24.includes(name));

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-item-choice-"));
const fileUrl = (name: string) =>
  `file:${path.join(tmpDir, name).replace(/\\/g, "/")}`;
const tursoUrl = fileUrl("turso.db");
const deployUrl = fileUrl("deploy.db");

/** The stored mode of each seeded auction, before the migration. */
const SEEDED_MODES: Record<string, string> = {
  anonymous: "ANONYMOUS",
  "legacy-bids": "ITEM_CHOICE",
  "legacy-empty": "ITEM_CHOICE",
  "per-bid": "PER_BID",
  visible: "VISIBLE",
};
const MIGRATED_MODES: Record<string, string> = {
  ...SEEDED_MODES,
  "legacy-bids": "ANONYMOUS",
  "legacy-empty": "ANONYMOUS",
};
const ITEM_AUCTIONS = ["legacy-bids", "per-bid", "visible"];

const T0 = "2025-11-01T10:00:00.000Z";
const T1 = "2025-11-02T10:00:00.000Z";

/**
 * Data as v1.24.0 stores it, written as raw SQL: the current Prisma client
 * knows columns the v1.24.0 schema lacks, and it cannot write ITEM_CHOICE.
 */
const SEED: string[] = [
  `INSERT INTO "users" ("id", "email", "name", "createdAt", "updatedAt") VALUES
     ('owner', 'owner@example.test', 'owner', '${T0}', '${T0}'),
     ('dora', 'dora@example.test', 'dora', '${T0}', '${T0}'),
     ('erin', 'erin@example.test', 'erin', '${T0}', '${T0}')`,
  `INSERT INTO "currencies" ("code", "name", "symbol") VALUES ('EUR', 'Euro', '€')`,
  ...Object.entries(SEEDED_MODES).map(
    ([id, mode]) => `INSERT INTO "auctions" ("id", "name", "description",
       "joinMode", "memberCanInvite", "inviteToken", "bidderVisibility",
       "createdAt", "updatedAt", "creatorId")
     VALUES ('${id}', '${id}', 'About ${id}', 'LINK', true,
       ${id === "legacy-bids" ? "'invite-legacy'" : "NULL"}, '${mode}',
       '${T0}', '${T1}', 'owner')`,
  ),
  ...Object.keys(SEEDED_MODES).map(
    (
      id,
    ) => `INSERT INTO "auction_members" ("id", "auctionId", "userId", "role", "joinedAt") VALUES
       ('${id}-owner', '${id}', 'owner', 'OWNER', '${T0}'),
       ('${id}-dora', '${id}', 'dora', 'BIDDER', '${T0}'),
       ('${id}-erin', '${id}', 'erin', 'BIDDER', '${T0}')`,
  ),
  ...ITEM_AUCTIONS.flatMap((auctionId) => [
    `INSERT INTO "auction_items" ("id", "auctionId", "name", "currencyCode",
       "startingBid", "currentBid", "highestBidderId", "isPublished",
       "createdAt", "updatedAt", "creatorId")
     VALUES ('${auctionId}-item', '${auctionId}', '${auctionId}-item', 'EUR',
       1, 20, 'erin', true, '${T0}', '${T1}', 'owner')`,
    `INSERT INTO "bids" ("id", "auctionItemId", "userId", "amount",
       "normalizedAmount", "isAnonymous", "createdAt") VALUES
       ('${auctionId}-item-dora', '${auctionId}-item', 'dora', 10, 10, false, '${T0}'),
       ('${auctionId}-item-erin', '${auctionId}-item', 'erin', 20, 20,
         ${auctionId === "per-bid"}, '${T1}')`,
  ]),
  `INSERT INTO "auction_leaves" ("id", "auctionId", "userId", "leftAt")
   VALUES ('leave-1', 'legacy-empty', 'owner', '${T1}')`,
  `INSERT INTO "auction_invites" ("id", "auctionId", "email", "role", "token", "createdAt", "senderId")
   VALUES ('invite-1', 'legacy-bids', 'guest@example.test', 'BIDDER', 'token-1', '${T0}', 'owner')`,
];

type Row = Record<string, unknown>;

async function rows(client: Client, sql: string): Promise<Row[]> {
  const result = await client.execute(sql);
  return result.rows.map((row) =>
    Object.fromEntries(result.columns.map((name, i) => [name, row[i]])),
  );
}

const TABLES = [
  "users",
  "auctions",
  "auction_members",
  "auction_items",
  "bids",
  "auction_leaves",
  "auction_invites",
];
/** Tables the upgrade must leave exactly as they were. */
const UNCHANGED_TABLES = TABLES.filter(
  (table) => table !== "auctions" && table !== "auction_items",
);

/** Every row of the tables the upgrade touches or must keep. */
async function snapshot(client: Client): Promise<Record<string, Row[]>> {
  const result: Record<string, Row[]> = {};
  for (const table of TABLES) {
    result[table] = await rows(
      client,
      `SELECT * FROM "${table}" ORDER BY "id"`,
    );
  }
  return result;
}

/**
 * The database after the upgrade: every row kept, ITEM_CHOICE auctions
 * ANONYMOUS, every auction with its own key and every item announced.
 */
async function assertUpgraded(client: Client, before: Record<string, Row[]>) {
  const after = await snapshot(client);

  for (const table of TABLES) {
    assert.equal(
      after[table].length,
      before[table].length,
      `${table}: no rows lost`,
    );
  }

  // Auctions: only the mode changes, and the rebuild adds channelKey.
  const keys = after.auctions.map((row) => row.channelKey as string);
  for (const key of keys) assert.match(key, CHANNEL_KEY_PATTERN);
  assert.equal(
    new Set(keys).size,
    keys.length,
    "every auction has its own key",
  );
  assert.deepEqual(
    after.auctions.map((row) => {
      const rest = { ...row };
      delete rest.channelKey;
      return rest;
    }),
    before.auctions.map((row) => ({
      ...row,
      bidderVisibility: MIGRATED_MODES[row.id as string],
    })),
  );

  // Items gain announcedAt = createdAt and nothing else.
  assert.deepEqual(
    after.auction_items.map((row) => {
      assert.equal(row.announcedAt, row.createdAt, `${row.id}: announced`);
      const rest = { ...row };
      delete rest.announcedAt;
      return rest;
    }),
    before.auction_items,
  );

  for (const table of UNCHANGED_TABLES) {
    assert.deepEqual(after[table], before[table], `${table} unchanged`);
  }

  assert.deepEqual(
    await rows(
      client,
      `SELECT "id" FROM "auctions"
       WHERE "bidderVisibility" NOT IN ('VISIBLE', 'ANONYMOUS', 'PER_BID')`,
    ),
    [],
    "every stored mode is one the Prisma enum lists",
  );
  // The rebuilt table stores the mode as plain text, with no CHECK that
  // could have rejected ITEM_CHOICE rows while they were copied.
  const [table] = await rows(
    client,
    `SELECT "sql" FROM "sqlite_master" WHERE "type" = 'table' AND "name" = 'auctions'`,
  );
  assert.match(
    String(table.sql),
    /"bidderVisibility" TEXT NOT NULL DEFAULT 'VISIBLE'/,
  );
  assert.doesNotMatch(String(table.sql), /\bCHECK\b/i);
  assert.deepEqual(await rows(client, "PRAGMA foreign_key_check"), []);
  assert.deepEqual(await rows(client, "PRAGMA integrity_check"), [
    { integrity_check: "ok" },
  ]);
  const indexes = await rows(client, `PRAGMA index_list("auctions")`);
  for (const name of ["auctions_channelKey_key", "auctions_inviteToken_key"]) {
    assert.ok(
      indexes.some((row) => row.name === name && Number(row.unique) === 1),
      `${name} is a unique index`,
    );
  }
}

/** The current client reads every column of the upgraded auctions. */
async function assertPrismaReads(prisma: PrismaClient) {
  const auctions = await prisma.auction.findMany({ orderBy: { id: "asc" } });
  assert.deepEqual(
    Object.fromEntries(auctions.map((a) => [a.id, a.bidderVisibility])),
    MIGRATED_MODES,
  );
  for (const auction of auctions) {
    assert.match(auction.channelKey, CHANNEL_KEY_PATTERN);
  }

  const item = await prisma.auctionItem.findUnique({
    where: { id: "legacy-bids-item" },
    include: { auction: true, bids: { orderBy: { amount: "asc" } } },
  });
  assert.equal(item?.auction.bidderVisibility, "ANONYMOUS");
  assert.equal(item?.auction.inviteToken, "invite-legacy");
  assert.deepEqual(
    item?.bids.map((bid) => [bid.userId, bid.amount, bid.isAnonymous]),
    [
      ["dora", 10, false],
      ["erin", 20, false],
    ],
  );
}

/** The reported failure: Prisma cannot read a legacy auction. */
async function assertLegacyUnreadable(prisma: PrismaClient) {
  // Selects columns v1.24.0 has: the full model also reads later columns.
  await assert.rejects(
    prisma.auction.findMany({ select: { id: true, bidderVisibility: true } }),
    (error: unknown) =>
      (error as { code?: string }).code === "P2023" &&
      String((error as Error).message).includes("ITEM_CHOICE"),
  );
}

const projectRequire = createRequire(path.join(process.cwd(), "package.json"));
const prismaCli = projectRequire.resolve("prisma/build/index.js");
let deployRuns = 0;

/**
 * Runs `prisma migrate deploy` against `url` with the given migration
 * folders, through a Prisma config file written for this run, so the
 * project's `.env` and `DATABASE_URL` play no part.
 */
function migrateDeploy(url: string, migrations: string[]): string {
  const run = ++deployRuns;
  const dir = path.join(tmpDir, `migrations-${run}`);
  fs.mkdirSync(dir);
  fs.copyFileSync(
    path.join(MIGRATIONS_DIR, "migration_lock.toml"),
    path.join(dir, "migration_lock.toml"),
  );
  for (const name of migrations) {
    fs.cpSync(path.join(MIGRATIONS_DIR, name), path.join(dir, name), {
      recursive: true,
    });
  }
  const config = path.join(tmpDir, `prisma.config.${run}.mjs`);
  fs.writeFileSync(
    config,
    `export default ${JSON.stringify({
      schema: path.join(process.cwd(), "prisma", "schema.prisma"),
      migrations: { path: dir },
      datasource: { url },
    })};\n`,
  );
  const result = spawnSync(
    process.execPath,
    [prismaCli, "migrate", "deploy", "--config", config],
    {
      cwd: process.cwd(),
      env: { ...process.env, PRISMA_HIDE_UPDATE_MESSAGE: "1" },
      encoding: "utf-8",
    },
  );
  const output = `${result.stdout}\n${result.stderr}`;
  assert.equal(result.status, 0, `prisma migrate deploy failed:\n${output}`);
  return output;
}

/** Migrations `prisma migrate deploy` recorded as finished, by name. */
async function deployedMigrations(client: Client): Promise<string[]> {
  const recorded = await rows(
    client,
    `SELECT "migration_name" FROM "_prisma_migrations"
     WHERE "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
     ORDER BY "migration_name"`,
  );
  return recorded.map((row) => row.migration_name as string);
}

/** Where each name appears in `output`, to check the order deploy used. */
function positions(output: string, names: string[]): number[] {
  return names.map((name) => {
    const at = output.indexOf(name);
    assert.ok(at >= 0, `deploy output names ${name}`);
    return at;
  });
}

let turso: Client;
let deploy: Client;
let prisma: PrismaClient;
let deployPrisma: PrismaClient;
let bidService: typeof import("@/lib/services/bid.service");
let tursoBefore: Record<string, Row[]>;
let deployBefore: Record<string, Row[]>;
let firstRun: MigrateRun;
let deployOutput: string;

before(async () => {
  process.env.DATABASE_URL = tursoUrl;
  turso = createClient({ url: tursoUrl });
  deploy = createClient({ url: deployUrl });
  prisma = new PrismaClient({ adapter: new PrismaLibSql({ url: tursoUrl }) });
  deployPrisma = new PrismaClient({
    adapter: new PrismaLibSql({ url: deployUrl }),
  });
  // The services read through this client (see @/lib/prisma).
  (globalThis as unknown as { prisma?: unknown }).prisma = prisma;
  bidService = await import("@/lib/services/bid.service");

  // Turso at v1.24.0, with its data.
  await migrateLikeTurso(turso, V1_24);
  await turso.executeMultiple(SEED.join(";\n") + ";");
  tursoBefore = await snapshot(turso);
  await assertLegacyUnreadable(prisma);
  firstRun = await migrateLikeTurso(turso);

  // Self-hosted SQLite at v1.24.0, with the same data.
  migrateDeploy(deployUrl, V1_24);
  await deploy.executeMultiple(SEED.join(";\n") + ";");
  deployBefore = await snapshot(deploy);
  await assertLegacyUnreadable(deployPrisma);
  deployOutput = migrateDeploy(deployUrl, listMigrations());
});

after(async () => {
  await prisma?.$disconnect();
  await deployPrisma?.$disconnect();
  turso?.close();
  deploy?.close();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch (err) {
    // A local @libsql/client database file can stay open on Windows.
    if ((err as NodeJS.ErrnoException).code !== "EBUSY") throw err;
  }
});

test("the ITEM_CHOICE migration sorts after the auctions table rebuild", () => {
  assert.deepEqual(UPGRADE.slice(0, AFTER_V1_24.length), AFTER_V1_24);
  assert.equal(
    new Set(listMigrations().map((name) => name.slice(0, 14))).size,
    listMigrations().length,
    "no two migrations share a timestamp",
  );
});

test("the migration is plain data SQL with no transaction of its own", () => {
  assert.doesNotMatch(MIGRATION_SQL, /\b(BEGIN|COMMIT|PRAGMA)\b/i);
  assert.match(
    MIGRATION_SQL,
    /UPDATE "auctions"\s+SET "bidderVisibility" = 'ANONYMOUS'\s+WHERE "bidderVisibility" = 'ITEM_CHOICE';/,
  );
});

test("the seed holds ITEM_CHOICE auctions at v1.24.0", () => {
  for (const before of [tursoBefore, deployBefore]) {
    assert.deepEqual(
      Object.fromEntries(
        before.auctions.map((row) => [row.id, row.bidderVisibility]),
      ),
      SEEDED_MODES,
    );
    assert.ok(before.auctions.every((row) => !("channelKey" in row)));
  }
});

test("the Turso migrator applies the three migrations in order", () => {
  assert.deepEqual(firstRun.applied, UPGRADE);
  assert.deepEqual(firstRun.skipped, V1_24);
});

test("Turso: ITEM_CHOICE auctions become ANONYMOUS, with keys and no data loss", async () => {
  await assertUpgraded(turso, tursoBefore);
});

test("prisma migrate deploy applies the three migrations in order", async () => {
  assert.deepEqual(await deployedMigrations(deploy), listMigrations());
  const at = positions(deployOutput, AFTER_V1_24);
  assert.deepEqual(
    at,
    [...at].sort((a, b) => a - b),
    `deploy order:\n${deployOutput}`,
  );
  for (const name of V1_24) assert.ok(!deployOutput.includes(name));
  // A second deploy finds nothing to apply.
  assert.match(
    migrateDeploy(deployUrl, listMigrations()),
    /No pending migrations to apply/,
  );
});

test("migrate deploy: ITEM_CHOICE auctions become ANONYMOUS, with keys and no data loss", async () => {
  await assertUpgraded(deploy, deployBefore);
});

test("Prisma reads the migrated auctions again", async () => {
  await assertPrismaReads(prisma);
  await assertPrismaReads(deployPrisma);

  // The dashboard reader, which failed for anyone who bid on such an item.
  const doraItems = await bidService.getUserBidItems("dora");
  assert.deepEqual(doraItems.map((row) => row.id).sort(), [
    "legacy-bids-item",
    "per-bid-item",
    "visible-item",
  ]);
});

test("running the migration again changes nothing", async () => {
  const migrated = await snapshot(turso);

  const secondRun = await migrateLikeTurso(turso);
  assert.deepEqual(secondRun.applied, []);

  // Run by hand, as a self-hosted owner might, through libSQL and through
  // the statement-by-statement path the SQLite tests use.
  await turso.executeMultiple(MIGRATION_SQL);
  await applyMigrations(prisma, [MIGRATION]);

  assert.deepEqual(await snapshot(turso), migrated);
});
