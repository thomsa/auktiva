import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import type net from "node:net";
import os from "node:os";
import path from "node:path";
import { Channels } from "@/lib/realtime/events";
import { applyMigrations } from "@/lib/testing/apply-migrations";
import type { NextApiRequest, NextApiResponse } from "next";
import type { LadderBid } from "@/lib/ladder-bid";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-broadcast-"));
const dbFile = path.join(tmpDir, "test.db");
const SECRET = "test-secret-for-auction-bid-broadcast";

const USERS = {
  owner: { id: "bc_owner", name: "Olga Organizer" },
  creator: { id: "bc_creator", name: "Cleo Creator" },
  bea: { id: "bc_bea", name: "Bea Bidwell" },
  ben: { id: "bc_ben", name: "Ben Bidmore" },
  mia: { id: "bc_mia", name: "Mia Member" },
  nora: { id: "bc_nora", name: "Nora Nonmember" },
} as const;
type UserKey = keyof typeof USERS;
const MEMBERS: UserKey[] = ["owner", "creator", "bea", "ben", "mia"];
const emailOf = (id: string) => `${id}@broadcast.test`;

const AUCTIONS = {
  visible: { id: "bc_a_visible", mode: "VISIBLE" },
  anonymous: { id: "bc_a_anonymous", mode: "ANONYMOUS" },
  perBid: { id: "bc_a_per_bid", mode: "PER_BID" },
} as const;

interface ItemFixture {
  id: string;
  auctionId: string;
  isPublished: boolean;
  bidderAnonymous?: boolean;
  createdAt: string;
  announcedAt: string | null;
}

const ITEMS = {
  visible: {
    id: "bc_i_visible",
    auctionId: AUCTIONS.visible.id,
    isPublished: true,
    createdAt: "2026-01-01T09:00:00.000Z",
    announcedAt: "2026-01-01T09:00:00.000Z",
  },
  visibleFlag: {
    id: "bc_i_visible_flag",
    auctionId: AUCTIONS.visible.id,
    isPublished: true,
    bidderAnonymous: true,
    createdAt: "2026-01-01T10:00:00.000Z",
    announcedAt: "2026-01-01T10:00:00.000Z",
  },
  quiet: {
    id: "bc_i_quiet",
    auctionId: AUCTIONS.visible.id,
    isPublished: true,
    createdAt: "2026-01-01T11:00:00.000Z",
    announcedAt: "2026-01-01T11:00:00.000Z",
  },
  anonymous: {
    id: "bc_i_anonymous",
    auctionId: AUCTIONS.anonymous.id,
    isPublished: true,
    createdAt: "2026-01-01T09:00:00.000Z",
    announcedAt: "2026-01-01T09:00:00.000Z",
  },
  announcedFirst: {
    id: "bc_i_announced_first",
    auctionId: AUCTIONS.perBid.id,
    isPublished: true,
    createdAt: "2026-01-03T09:00:00.000Z",
    announcedAt: "2026-01-02T09:00:00.000Z",
  },
  neverAnnounced: {
    id: "bc_i_never_announced",
    auctionId: AUCTIONS.perBid.id,
    isPublished: true,
    createdAt: "2026-01-05T09:00:00.000Z",
    announcedAt: null,
  },
  announcedLate: {
    id: "bc_i_announced_late",
    auctionId: AUCTIONS.perBid.id,
    isPublished: true,
    createdAt: "2026-01-01T09:00:00.000Z",
    announcedAt: "2026-01-10T09:00:00.000Z",
  },
  draft: {
    id: "bc_i_draft",
    auctionId: AUCTIONS.perBid.id,
    isPublished: false,
    createdAt: "2026-01-04T09:00:00.000Z",
    announcedAt: null,
  },
} satisfies Record<string, ItemFixture>;

interface BidFixture {
  item: ItemFixture;
  bidder: UserKey;
  amount: number;
  isAnonymous: boolean;
  hidden: boolean;
}

const BIDS: BidFixture[] = [
  {
    item: ITEMS.visible,
    bidder: "bea",
    amount: 10,
    isAnonymous: false,
    hidden: false,
  },
  {
    item: ITEMS.visibleFlag,
    bidder: "bea",
    amount: 10,
    isAnonymous: false,
    hidden: true,
  },
  {
    item: ITEMS.anonymous,
    bidder: "bea",
    amount: 10,
    isAnonymous: false,
    hidden: true,
  },
  {
    item: ITEMS.announcedFirst,
    bidder: "bea",
    amount: 10,
    isAnonymous: false,
    hidden: false,
  },
  {
    item: ITEMS.announcedFirst,
    bidder: "ben",
    amount: 20,
    isAnonymous: true,
    hidden: true,
  },
  {
    item: ITEMS.announcedFirst,
    bidder: "bea",
    amount: 30,
    isAnonymous: true,
    hidden: true,
  },
  {
    item: ITEMS.announcedFirst,
    bidder: "ben",
    amount: 40,
    isAnonymous: false,
    hidden: false,
  },
];
const OUTBID_COUNT = 3;

type Route = (req: NextApiRequest, res: NextApiResponse) => Promise<void>;
interface Services {
  prisma: typeof import("@/lib/prisma").prisma;
  encode: typeof import("next-auth/jwt").encode;
  itemService: typeof import("@/lib/services/item.service");
  realtimeChannels: typeof import("@/lib/services/realtime-channel.service");
  bidsRoute: Route;
  detailsRoute: Route;
}
let services: Services;

interface PublishedEvent {
  name: string;
  channels: string[];
  raw: string;
  data: Record<string, unknown>;
}
const published: PublishedEvent[] = [];
let realtimeStub: http.Server;

const countPublished = (name: string) =>
  published.filter((event) => event.name === name).length;

async function waitFor(condition: () => boolean, what: string) {
  const deadline = Date.now() + 10_000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function recordPublishedEvent(body: string) {
  const payload = JSON.parse(body) as {
    name: string;
    channels?: string[];
    channel?: string;
    data: string;
  };
  published.push({
    name: payload.name,
    channels: payload.channels ?? [payload.channel ?? ""],
    raw: payload.data,
    data: JSON.parse(payload.data),
  });
}

async function startRealtimeStub(): Promise<string> {
  realtimeStub = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      if (req.method === "POST" && req.url?.includes("/events")) {
        recordPublishedEvent(body);
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end("{}");
    });
  });
  await new Promise<void>((resolve) =>
    realtimeStub.listen(0, "127.0.0.1", resolve),
  );
  return String((realtimeStub.address() as net.AddressInfo).port);
}

function configureEnvironment(realtimePort: string) {
  process.env.DATABASE_URL = `file:${dbFile.replace(/\\/g, "/")}`;
  process.env.AUTH_SECRET = SECRET;
  process.env.NEXTAUTH_SECRET = SECRET;
  process.env.NEXTAUTH_URL = "http://localhost:3000";
  delete process.env.EMAIL_PROVIDER;
  delete process.env.BREVO_API_KEY;
  process.env.NEXT_PUBLIC_REALTIME_DRIVER = "soketi";
  process.env.SOKETI_APP_ID = "broadcast-test";
  process.env.NEXT_PUBLIC_SOKETI_APP_KEY = "broadcast-key";
  process.env.SOKETI_APP_SECRET = "broadcast-secret";
  process.env.SOKETI_HOST = "127.0.0.1";
  process.env.SOKETI_PORT = realtimePort;
  process.env.SOKETI_USE_TLS = "false";
  process.env.NEXT_PUBLIC_SOKETI_HOST = "127.0.0.1";
  process.env.NEXT_PUBLIC_SOKETI_PORT = realtimePort;
  process.env.NEXT_PUBLIC_SOKETI_USE_TLS = "false";
}

async function loadServices(): Promise<Services> {
  const { prisma } = await import("@/lib/prisma");
  const { encode } = await import("next-auth/jwt");
  return {
    prisma,
    encode,
    itemService: await import("@/lib/services/item.service"),
    realtimeChannels: await import("@/lib/services/realtime-channel.service"),
    bidsRoute: (await import("@/pages/api/auctions/[id]/items/[itemId]/bids"))
      .default,
    detailsRoute: (await import("@/pages/api/auctions/[id]/details")).default,
  };
}

async function seedFixtures() {
  const { prisma } = services;
  await prisma.currency.create({
    data: { code: "EUR", name: "Euro", symbol: "€" },
  });
  const users = Object.values(USERS);
  await prisma.user.createMany({
    data: users.map((user) => ({ ...user, email: emailOf(user.id) })),
  });
  await prisma.userSettings.createMany({
    data: users.map((user) => ({ userId: user.id, emailOnOutbid: false })),
  });

  for (const auction of Object.values(AUCTIONS)) {
    await prisma.auction.create({
      data: {
        id: auction.id,
        name: auction.id,
        creatorId: USERS.owner.id,
        bidderVisibility: auction.mode,
      },
    });
    await prisma.auctionMember.createMany({
      data: MEMBERS.map((member) => ({
        auctionId: auction.id,
        userId: USERS[member].id,
        role: member === "owner" ? ("OWNER" as const) : ("BIDDER" as const),
      })),
    });
  }

  for (const item of Object.values(ITEMS) as ItemFixture[]) {
    await prisma.auctionItem.create({
      data: {
        id: item.id,
        name: item.id,
        auctionId: item.auctionId,
        currencyCode: "EUR",
        creatorId: USERS.creator.id,
        startingBid: 1,
        minBidIncrement: 1,
        isPublished: item.isPublished,
        bidderAnonymous: item.bidderAnonymous ?? false,
        createdAt: new Date(item.createdAt),
        announcedAt: item.announcedAt ? new Date(item.announcedAt) : null,
      },
    });
  }
}

async function placeBid(bid: BidFixture) {
  const response = await call(
    services.bidsRoute,
    "POST",
    { id: bid.item.auctionId, itemId: bid.item.id },
    USERS[bid.bidder].id,
    { amount: bid.amount, isAnonymous: bid.isAnonymous },
  );
  assert.equal(
    response.status,
    201,
    `${bid.bidder} on ${bid.item.id}: ${JSON.stringify(response.body)}`,
  );
  return response.body as { id: string };
}

const placedBidIds = new Map<BidFixture, string>();

before(async () => {
  configureEnvironment(await startRealtimeStub());
  services = await loadServices();
  await applyMigrations(services.prisma);
  await seedFixtures();

  for (const bid of BIDS) {
    placedBidIds.set(bid, (await placeBid(bid)).id);
    await pause(5);
  }

  await waitFor(() => countPublished("bid:new") === BIDS.length, "bid:new");
  await waitFor(
    () =>
      countPublished("bid:outbid") === OUTBID_COUNT &&
      countPublished("notification:new") === OUTBID_COUNT,
    "outbid events",
  );
});

after(async () => {
  await pause(200);
  await services?.prisma.$disconnect();
  await new Promise<void>((resolve) => realtimeStub.close(() => resolve()));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function sessionCookie(userId: string): Promise<string> {
  const token = await services.encode({
    token: { id: userId, sub: userId, email: emailOf(userId) },
    secret: SECRET,
  });
  return `next-auth.session-token=${token}`;
}

async function call(
  route: Route,
  method: string,
  query: Record<string, string>,
  userId: string,
  body?: unknown,
): Promise<{ status: number; body: unknown }> {
  const cookie = await sessionCookie(userId);
  const separator = cookie.indexOf("=");
  const req = {
    method,
    url: "/api/test",
    query,
    body,
    headers: {
      host: "localhost:3000",
      cookie,
      "content-type": "application/json",
    },
    cookies: { [cookie.slice(0, separator)]: cookie.slice(separator + 1) },
  } as unknown as NextApiRequest;

  const headers = new Map<string, unknown>();
  const result = { status: 200, body: undefined as unknown };
  const res: Record<string, unknown> = {
    statusCode: 200,
    status(code: number) {
      result.status = code;
      res.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      result.body = payload;
      return res;
    },
    setHeader(name: string, value: unknown) {
      headers.set(name.toLowerCase(), value);
      return res;
    },
    getHeader(name: string) {
      return headers.get(name.toLowerCase());
    },
  };

  await route(req, res as unknown as NextApiResponse);
  return result;
}

async function channelKeyOf(auctionId: string): Promise<string> {
  const { channelKey } = await services.prisma.auction.findUniqueOrThrow({
    where: { id: auctionId },
    select: { channelKey: true },
  });
  assert.ok(channelKey, `${auctionId} has a channel key`);
  return channelKey;
}

function bidNewEventsFor(bidId: string) {
  return published.filter(
    (event) => event.name === "bid:new" && event.data.bidId === bidId,
  );
}

function leaksBidder(serialized: string, bidder: UserKey) {
  const user = USERS[bidder];
  return (
    serialized.includes(user.id) ||
    serialized.includes(user.name) ||
    serialized.includes(emailOf(user.id))
  );
}

for (const bid of BIDS) {
  const label = `${bid.item.id} ${bid.bidder} ${bid.amount}${bid.hidden ? " (hidden)" : ""}`;

  test(`${label}: one trigger reaches the item and auction channels`, async () => {
    const events = bidNewEventsFor(placedBidIds.get(bid)!);
    assert.equal(events.length, 1, "exactly one recorded trigger");
    const channelKey = await channelKeyOf(bid.item.auctionId);
    assert.deepEqual(events[0].channels, [
      Channels.item(bid.item.id, channelKey),
      Channels.privateAuction(bid.item.auctionId, channelKey),
    ]);
    assert.equal(events[0].data.itemId, bid.item.id);
    assert.equal(events[0].data.auctionId, bid.item.auctionId);
    assert.equal(events[0].data.amount, bid.amount);
  });

  test(`${label}: the shared payload names only a visible bidder`, () => {
    const [event] = bidNewEventsFor(placedBidIds.get(bid)!);
    if (bid.hidden) {
      assert.equal("bidderId" in event.data, false, event.raw);
      assert.equal(event.data.bidderName, null, event.raw);
      assert.equal(event.data.isAnonymous, true, event.raw);
      assert.equal(leaksBidder(event.raw, bid.bidder), false, event.raw);
    } else {
      assert.equal(event.data.bidderId, USERS[bid.bidder].id);
      assert.equal(event.data.bidderName, USERS[bid.bidder].name);
      assert.equal(event.data.isAnonymous, false);
      assert.equal(event.raw.includes(emailOf(USERS[bid.bidder].id)), false);
    }
  });
}

test("with realtime disabled a bid publishes nothing", async () => {
  const driver = process.env.NEXT_PUBLIC_REALTIME_DRIVER;
  process.env.NEXT_PUBLIC_REALTIME_DRIVER = "disabled";
  const publishedBefore = published.length;
  try {
    await placeBid({
      item: ITEMS.quiet,
      bidder: "bea",
      amount: 10,
      isAnonymous: false,
      hidden: false,
    });
    await services.realtimeChannels.publishBidToItemAndAuction(
      ITEMS.quiet.auctionId,
      ITEMS.quiet.id,
      "bid:new",
      {
        itemId: ITEMS.quiet.id,
        auctionId: ITEMS.quiet.auctionId,
        bidId: "direct",
        amount: 10,
        currencyCode: "EUR",
        bidderName: null,
        isAnonymous: true,
        timestamp: new Date().toISOString(),
        highestBid: 10,
      },
    );
    await pause(300);
    assert.equal(published.length, publishedBefore);
  } finally {
    process.env.NEXT_PUBLIC_REALTIME_DRIVER = driver;
  }
});

interface DetailsItem {
  id: string;
  lotNumber: number | null;
  lastBidAt: string | null;
  lastBids: LadderBid[];
}

async function detailsFor(viewer: UserKey) {
  const response = await call(
    services.detailsRoute,
    "GET",
    { id: AUCTIONS.perBid.id },
    USERS[viewer].id,
  );
  return response as {
    status: number;
    body: { items: DetailsItem[] };
  };
}

async function itemsFor(viewer: UserKey) {
  const response = await detailsFor(viewer);
  assert.equal(response.status, 200, `${viewer}: details`);
  return new Map(response.body.items.map((item) => [item.id, item]));
}

const EXPECTED_LOTS = new Map([
  [ITEMS.announcedFirst.id, 1],
  [ITEMS.neverAnnounced.id, 2],
  [ITEMS.announcedLate.id, 3],
]);

const EXPECTED_LADDER = [
  { amount: 40, bidderName: USERS.ben.name, isAnonymous: false, by: "ben" },
  { amount: 30, bidderName: null, isAnonymous: true, by: "bea" },
  { amount: 20, bidderName: null, isAnonymous: true, by: "ben" },
] as const;

for (const viewer of MEMBERS) {
  test(`details for ${viewer}: the last three bids newest first in the member view`, async () => {
    const items = await itemsFor(viewer);
    const lot = items.get(ITEMS.announcedFirst.id)!;
    assert.deepEqual(
      lot.lastBids.map((bid) => ({
        amount: bid.amount,
        bidderName: bid.bidderName,
        isAnonymous: bid.isAnonymous,
        isMine: bid.isMine,
      })),
      EXPECTED_LADDER.map((line) => ({
        amount: line.amount,
        bidderName: line.bidderName,
        isAnonymous: line.isAnonymous,
        isMine: line.by === viewer,
      })),
    );
    assert.equal(lot.lastBidAt, lot.lastBids[0].createdAt);

    const ladders = JSON.stringify([...items.values()].map((i) => i.lastBids));
    assert.equal(ladders.includes("userId"), false, ladders);
    for (const bidder of ["bea", "ben"] as const) {
      assert.equal(ladders.includes(USERS[bidder].id), false, ladders);
    }
    assert.equal(ladders.includes(USERS.bea.name), false, ladders);

    const quiet = items.get(ITEMS.neverAnnounced.id)!;
    assert.deepEqual(quiet.lastBids, []);
    assert.equal(quiet.lastBidAt, null);
  });

  test(`details for ${viewer}: lot numbers match every other viewer`, async () => {
    const items = await itemsFor(viewer);
    for (const [itemId, lotNumber] of EXPECTED_LOTS) {
      assert.equal(items.get(itemId)?.lotNumber, lotNumber, itemId);
    }
    if (viewer === "creator") {
      assert.equal(items.get(ITEMS.draft.id)?.lotNumber, null);
    } else {
      assert.equal(items.has(ITEMS.draft.id), false);
    }
  });
}

test("details refuse a signed-in user who is not a member", async () => {
  const response = await detailsFor("nora");
  assert.equal(response.status, 403);
});

test("getItemLotNumber numbers published items and skips drafts", async () => {
  const { getItemLotNumber } = services.itemService;
  for (const [itemId, lotNumber] of EXPECTED_LOTS) {
    assert.equal(await getItemLotNumber(itemId), lotNumber, itemId);
  }
  assert.equal(await getItemLotNumber(ITEMS.draft.id), null);
  assert.equal(await getItemLotNumber("bc_missing"), null);
});
