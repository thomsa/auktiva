import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { NextApiRequest, NextApiResponse } from "next";
import { applyMigrations } from "@/lib/testing/apply-migrations";
import type { ApiContext, ApiHandler } from "@/lib/api/types";

/**
 * The item API follows the item page: members see published items and their
 * own drafts, never another member's draft. The bid list follows the same
 * rule, and nobody can bid on a draft. Runs against a throwaway SQLite
 * database built from the checked-in migrations.
 */

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-drafts-"));
const dbFile = path.join(tmpDir, "test.db");

type Services = {
  prisma: typeof import("@/lib/prisma").prisma;
  items: typeof import("@/lib/services/item.service");
  handlers: typeof import("@/lib/api/handlers/item.handlers");
  bids: typeof import("@/lib/api/handlers/bid.handlers");
  errors: typeof import("@/lib/api/errors");
};
let services: Services;

before(async () => {
  process.env.DATABASE_URL = `file:${dbFile.replace(/\\/g, "/")}`;
  delete process.env.EMAIL_PROVIDER;
  delete process.env.BREVO_API_KEY;
  const { prisma } = await import("@/lib/prisma");
  services = {
    prisma,
    items: await import("@/lib/services/item.service"),
    handlers: await import("@/lib/api/handlers/item.handlers"),
    bids: await import("@/lib/api/handlers/bid.handlers"),
    errors: await import("@/lib/api/errors"),
  };
  await applyMigrations(prisma);

  await prisma.currency.create({
    data: { code: "EUR", name: "Euro", symbol: "€" },
  });
  await prisma.user.createMany({
    data: ["owner", "creator", "member"].map((id) => ({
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
      { auctionId: "a1", userId: "creator", role: "CREATOR" },
      { auctionId: "a1", userId: "member", role: "BIDDER" },
    ],
  });
  await prisma.auctionItem.createMany({
    data: [
      { id: "published", isPublished: true, creatorId: "creator" },
      { id: "draft", isPublished: false, creatorId: "creator" },
      { id: "owner-draft", isPublished: false, creatorId: "owner" },
    ].map((item) => ({
      ...item,
      name: item.id,
      auctionId: "a1",
      currencyCode: "EUR",
    })),
  });
});

after(async () => {
  await services?.prisma.$disconnect();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function listedIds(viewerId: string) {
  const items = await services.items.getAuctionItems("a1", viewerId);
  return items.map((item) => item.id).sort();
}

async function call(
  handler: ApiHandler,
  itemId: string,
  userId: string,
  req: unknown = {},
) {
  let body: unknown;
  let status = 0;
  const res = {
    status(code: number) {
      status = code;
      return this;
    },
    json(value: unknown) {
      body = value;
      return this;
    },
  } as unknown as NextApiResponse;
  const ctx: ApiContext = {
    params: { id: "a1", itemId },
    session: {
      user: { id: userId, email: `${userId}@example.test` },
      expires: "2999-01-01T00:00:00.000Z",
    },
  };
  await handler(req as NextApiRequest, res, ctx);
  return { status, body };
}

async function getItem(itemId: string, userId: string) {
  const { status, body } = await call(
    services.handlers.getItem,
    itemId,
    userId,
  );
  return { status, body: body as { item: { id: string } } };
}

test("the item list shows members published items and their own drafts", async () => {
  assert.deepEqual(await listedIds("member"), ["published"]);
  assert.deepEqual(await listedIds("creator"), ["draft", "published"]);
  // Owners get no exception, as on the auction page.
  assert.deepEqual(await listedIds("owner"), ["owner-draft", "published"]);
});

test("a published item is readable by every member", async () => {
  for (const userId of ["member", "creator", "owner"]) {
    const { status, body } = await getItem("published", userId);
    assert.equal(status, 200);
    assert.equal(body.item.id, "published");
  }
});

test("a draft is readable by its creator", async () => {
  const { status, body } = await getItem("draft", "creator");
  assert.equal(status, 200);
  assert.equal(body.item.id, "draft");
});

test("another member's draft reads as not found", async () => {
  for (const userId of ["member", "owner"]) {
    await assert.rejects(
      getItem("draft", userId),
      services.errors.NotFoundError,
    );
  }
});

test("a draft's bids are listed only for its creator", async () => {
  const own = await call(services.bids.listBids, "draft", "creator");
  assert.equal(own.status, 200);
  assert.deepEqual(own.body, []);

  for (const userId of ["member", "owner"]) {
    await assert.rejects(
      call(services.bids.listBids, "draft", userId),
      services.errors.NotFoundError,
    );
    const published = await call(services.bids.listBids, "published", userId);
    assert.equal(published.status, 200);
  }
});

test("nobody can bid on a draft", async () => {
  for (const userId of ["member", "owner"]) {
    await assert.rejects(
      call(services.bids.placeBid, "draft", userId, {
        validatedBody: { amount: 10 },
      }),
      (err: unknown) =>
        err instanceof services.errors.BadRequestError &&
        /unpublished/.test(err.message),
    );
  }
  assert.equal(
    await services.prisma.bid.count({ where: { auctionItemId: "draft" } }),
    0,
  );
});

test("the list and auction pages share the rule", async () => {
  const listPage = await services.items.getAuctionItemsForListPage(
    "a1",
    "member",
  );
  assert.deepEqual(
    listPage.map((item) => item.id),
    ["published"],
  );
});
