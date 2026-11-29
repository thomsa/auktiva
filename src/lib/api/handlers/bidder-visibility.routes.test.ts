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

/**
 * Bidder visibility through the real wiring: the bid, item and item-list API
 * routes (middleware chain included), the item page's server-side data, the
 * list page, sidebar and dashboard readers, and the `bid:new` payload the
 * server publishes. Runs against a throwaway SQLite database built from the
 * checked-in migrations. The Soketi driver is pointed at a local HTTP stub
 * that records every published event; e-mail is left unconfigured.
 *
 * Every scenario has two bids on one open item: Bob bids first, then Alice
 * outbids him. Viewers are the item owner, Carol (a member who never bids),
 * Bob (outbid) and Alice (highest bidder).
 *
 * Legacy ITEM_CHOICE auctions cannot be read through Prisma at all (the enum
 * no longer lists the value), so they are covered here by a fail-closed
 * check, and the shared rule's ITEM_CHOICE branch by the unit tests of
 * `isBidderIdentityHidden` and `buildBidNewEvent`.
 */

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-visibility-"));
const dbFile = path.join(tmpDir, "test.db");
const SECRET = "test-secret-for-bidder-visibility";

const USERS = {
  owner: { id: "vis_owner", name: "Olga Itemowner" },
  carol: { id: "vis_carol", name: "Carol Onlooker" },
  bob: { id: "vis_bob", name: "Bob Outbidder" },
  alice: { id: "vis_alice", name: "Alice Topbidder" },
} as const;
type ViewerKey = keyof typeof USERS;
const emailOf = (id: string) => `${id}@visibility.test`;

interface Scenario {
  key: string;
  auctionId: string;
  itemId: string;
  /** The stored `Auction.bidderVisibility`. */
  mode: string;
  itemBidderAnonymous: boolean;
  /** `isAnonymous` each bidder sends with their bid. */
  bobAnonymous: boolean;
  aliceAnonymous: boolean;
  /** Expected for viewers other than the owner and the bidder. */
  bobHidden: boolean;
  aliceHidden: boolean;
}

const SCENARIOS: Scenario[] = [
  {
    key: "VISIBLE",
    auctionId: "vis_a_visible",
    itemId: "vis_i_visible",
    mode: "VISIBLE",
    itemBidderAnonymous: false,
    bobAnonymous: false,
    aliceAnonymous: false,
    bobHidden: false,
    aliceHidden: false,
  },
  {
    // Same VISIBLE auction: the deprecated item flag alone hides bidders.
    key: "VISIBLE + item bidderAnonymous",
    auctionId: "vis_a_visible",
    itemId: "vis_i_visible_flag",
    mode: "VISIBLE",
    itemBidderAnonymous: true,
    bobAnonymous: false,
    aliceAnonymous: false,
    bobHidden: true,
    aliceHidden: true,
  },
  {
    key: "ANONYMOUS",
    auctionId: "vis_a_anonymous",
    itemId: "vis_i_anonymous",
    mode: "ANONYMOUS",
    itemBidderAnonymous: false,
    bobAnonymous: false,
    aliceAnonymous: false,
    bobHidden: true,
    aliceHidden: true,
  },
  {
    // Bob bids by name, Alice anonymously.
    key: "PER_BID",
    auctionId: "vis_a_per_bid",
    itemId: "vis_i_per_bid",
    mode: "PER_BID",
    itemBidderAnonymous: false,
    bobAnonymous: false,
    aliceAnonymous: true,
    bobHidden: false,
    aliceHidden: true,
  },
];

/**
 * A legacy auction still holding the init migration's `ITEM_CHOICE` default,
 * which the `BidderVisibility` Prisma enum no longer lists. Its bids are
 * placed by a user of their own: Prisma refuses to load the row, and that
 * would also break the dashboard of anyone who bid on it.
 */
const LEGACY = {
  auctionId: "vis_a_item_choice",
  itemId: "vis_i_item_choice",
  bidder: { id: "vis_dora", name: "Dora Legacybidder" },
} as const;

type Route = (req: NextApiRequest, res: NextApiResponse) => Promise<void>;
type Services = {
  prisma: typeof import("@/lib/prisma").prisma;
  encode: typeof import("next-auth/jwt").encode;
  itemService: typeof import("@/lib/services/item.service");
  bidService: typeof import("@/lib/services/bid.service");
  bidsRoute: Route;
  itemRoute: Route;
  itemsRoute: Route;
};
let services: Services;

interface PublishedEvent {
  name: string;
  channels: string[];
  /** `data` exactly as it went over the wire. */
  raw: string;
  data: Record<string, unknown>;
}
const published: PublishedEvent[] = [];
let realtimeStub: http.Server;

async function waitFor(condition: () => boolean, what: string) {
  const deadline = Date.now() + 10_000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

before(async () => {
  // Pusher HTTP API stub: POST /apps/:appId/events with { name, channels, data }.
  realtimeStub = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      if (req.method === "POST" && req.url?.includes("/events")) {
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
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end("{}");
    });
  });
  await new Promise<void>((resolve) =>
    realtimeStub.listen(0, "127.0.0.1", resolve),
  );
  const realtimePort = String((realtimeStub.address() as net.AddressInfo).port);

  process.env.DATABASE_URL = `file:${dbFile.replace(/\\/g, "/")}`;
  process.env.AUTH_SECRET = SECRET;
  process.env.NEXTAUTH_SECRET = SECRET;
  process.env.NEXTAUTH_URL = "http://localhost:3000";
  delete process.env.EMAIL_PROVIDER;
  delete process.env.BREVO_API_KEY;
  process.env.NEXT_PUBLIC_REALTIME_DRIVER = "soketi";
  process.env.SOKETI_APP_ID = "visibility-test";
  process.env.NEXT_PUBLIC_SOKETI_APP_KEY = "visibility-key";
  process.env.SOKETI_APP_SECRET = "visibility-secret";
  process.env.SOKETI_HOST = "127.0.0.1";
  process.env.SOKETI_PORT = realtimePort;
  process.env.SOKETI_USE_TLS = "false";
  process.env.NEXT_PUBLIC_SOKETI_HOST = "127.0.0.1";
  process.env.NEXT_PUBLIC_SOKETI_PORT = realtimePort;
  process.env.NEXT_PUBLIC_SOKETI_USE_TLS = "false";

  const { prisma } = await import("@/lib/prisma");
  const { encode } = await import("next-auth/jwt");
  services = {
    prisma,
    encode,
    itemService: await import("@/lib/services/item.service"),
    bidService: await import("@/lib/services/bid.service"),
    bidsRoute: (await import("@/pages/api/auctions/[id]/items/[itemId]/bids"))
      .default,
    itemRoute: (await import("@/pages/api/auctions/[id]/items/[itemId]/index"))
      .default,
    itemsRoute: (await import("@/pages/api/auctions/[id]/items/index")).default,
  };
  await applyMigrations(prisma);

  await prisma.currency.create({
    data: { code: "EUR", name: "Euro", symbol: "€" },
  });
  const allUsers = [...Object.values(USERS), LEGACY.bidder];
  await prisma.user.createMany({
    data: allUsers.map((user) => ({ ...user, email: emailOf(user.id) })),
  });
  await prisma.userSettings.createMany({
    data: allUsers.map((user) => ({ userId: user.id, emailOnOutbid: false })),
  });

  const auctions = new Map(SCENARIOS.map((s) => [s.auctionId, s.mode]));
  for (const [auctionId, mode] of auctions) {
    await prisma.auction.create({
      data: {
        id: auctionId,
        name: auctionId,
        creatorId: USERS.owner.id,
        bidderVisibility: mode as "VISIBLE" | "ANONYMOUS" | "PER_BID",
      },
    });
    await prisma.auctionMember.createMany({
      data: [
        { auctionId, userId: USERS.owner.id, role: "OWNER" as const },
        { auctionId, userId: USERS.carol.id, role: "BIDDER" as const },
        { auctionId, userId: USERS.bob.id, role: "BIDDER" as const },
        { auctionId, userId: USERS.alice.id, role: "BIDDER" as const },
      ],
    });
  }

  for (const scenario of SCENARIOS) {
    await prisma.auctionItem.create({
      data: {
        id: scenario.itemId,
        name: scenario.itemId,
        auctionId: scenario.auctionId,
        currencyCode: "EUR",
        creatorId: USERS.owner.id,
        startingBid: 1,
        minBidIncrement: 1,
        isPublished: true,
        bidderAnonymous: scenario.itemBidderAnonymous,
      },
    });
  }

  // The legacy auction gets its bid while it can still be read, then the
  // stored mode is set to ITEM_CHOICE with raw SQL (it is not in the enum).
  await prisma.auction.create({
    data: {
      id: LEGACY.auctionId,
      name: LEGACY.auctionId,
      creatorId: USERS.owner.id,
    },
  });
  await prisma.auctionMember.createMany({
    data: [
      { auctionId: LEGACY.auctionId, userId: USERS.owner.id, role: "OWNER" },
      { auctionId: LEGACY.auctionId, userId: USERS.carol.id, role: "BIDDER" },
      {
        auctionId: LEGACY.auctionId,
        userId: LEGACY.bidder.id,
        role: "BIDDER",
      },
    ],
  });
  await prisma.auctionItem.create({
    data: {
      id: LEGACY.itemId,
      name: LEGACY.itemId,
      auctionId: LEGACY.auctionId,
      currencyCode: "EUR",
      creatorId: USERS.owner.id,
      startingBid: 1,
      isPublished: true,
      currentBid: 10,
      highestBidderId: LEGACY.bidder.id,
    },
  });
  await prisma.bid.create({
    data: {
      auctionItemId: LEGACY.itemId,
      userId: LEGACY.bidder.id,
      amount: 10,
      normalizedAmount: 10,
    },
  });
  await prisma.$executeRawUnsafe(
    `UPDATE "auctions" SET "bidderVisibility" = 'ITEM_CHOICE' WHERE "id" = ?`,
    LEGACY.auctionId,
  );

  for (const scenario of SCENARIOS) {
    const query = { id: scenario.auctionId, itemId: scenario.itemId };
    const bob = await call(services.bidsRoute, "POST", query, USERS.bob.id, {
      amount: 10,
      isAnonymous: scenario.bobAnonymous,
    });
    assert.equal(bob.status, 201, `${scenario.key}: Bob's bid`);
    const alice = await call(
      services.bidsRoute,
      "POST",
      query,
      USERS.alice.id,
      { amount: 20, isAnonymous: scenario.aliceAnonymous },
    );
    assert.equal(alice.status, 201, `${scenario.key}: Alice's bid`);
  }

  // Publishing is fire-and-forget. Wait for every bid event and for the
  // outbid chain (outbid event, then the in-app notification event) so no
  // query is still running when the database closes.
  const count = (name: string) =>
    published.filter((event) => event.name === name).length;
  await waitFor(
    () => count("bid:new") === SCENARIOS.length * 2,
    "bid:new events",
  );
  await waitFor(
    () =>
      count("bid:outbid") === SCENARIOS.length &&
      count("notification:new") === SCENARIOS.length,
    "outbid events",
  );
});

after(async () => {
  // Let the outbid e-mail check (a settings lookup) finish.
  await new Promise((resolve) => setTimeout(resolve, 200));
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

/** Calls a route like Next would and returns the status and JSON body. */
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

type ItemResponse = {
  item: { highestBidderId: string | null };
  bids: { user: { id: string; name: string | null } | null }[];
};
type BidList = { isAnonymous: boolean; user: { id: string } | null }[];
type ListedItem = {
  id: string;
  highestBidderId: string | null;
  winnerNotifiedUserId?: string | null;
};

/** Everything one viewer receives about one scenario's item. */
async function surfacesFor(scenario: Scenario, viewer: ViewerKey) {
  const viewerId = USERS[viewer].id;
  const query = { id: scenario.auctionId, itemId: scenario.itemId };
  const { itemService, bidService } = services;

  const item = await call(services.itemRoute, "GET", query, viewerId);
  const bids = await call(services.bidsRoute, "GET", query, viewerId);
  const items = await call(
    services.itemsRoute,
    "GET",
    { id: scenario.auctionId },
    viewerId,
  );
  assert.equal(item.status, 200, `${scenario.key}/${viewer}: getItem`);
  assert.equal(bids.status, 200, `${scenario.key}/${viewer}: listBids`);
  assert.equal(items.status, 200, `${scenario.key}/${viewer}: listItems`);

  const pageData = await itemService.getItemDetailPageData(
    scenario.itemId,
    scenario.auctionId,
    viewerId,
    scenario.mode,
    false,
    null,
  );
  assert.ok(pageData, `${scenario.key}/${viewer}: item page data`);

  const byId = <T extends { id: string }>(rows: T[]) =>
    rows.find((row) => row.id === scenario.itemId);

  return {
    getItem: item.body as ItemResponse,
    listBids: bids.body as BidList,
    listItems: byId(items.body as ListedItem[])!,
    itemPage: { item: pageData.item, bids: pageData.bids },
    listPage: byId(
      await itemService.getAuctionItemsForListPage(
        scenario.auctionId,
        viewerId,
      ),
    )!,
    sidebar: byId(
      await itemService.getAuctionItemsForSidebar(scenario.auctionId, viewerId),
    )!,
    dashboard: byId(await bidService.getUserBidItems(viewerId)) ?? null,
  };
}

async function bidNewEvents(scenario: Scenario) {
  const events = published.filter(
    (event) =>
      event.name === "bid:new" && event.data.itemId === scenario.itemId,
  );
  assert.equal(events.length, 2, `${scenario.key}: two bid:new events`);
  // Item events go out on the channel keyed with the auction's current key.
  const { channelKey } = await services.prisma.auction.findUniqueOrThrow({
    where: { id: scenario.auctionId },
    select: { channelKey: true },
  });
  assert.ok(channelKey, `${scenario.key}: auction has a channel key`);
  for (const event of events) {
    assert.deepEqual(event.channels, [
      Channels.item(scenario.itemId, channelKey),
    ]);
  }
  return {
    bob: events.find((event) => event.data.amount === 10)!,
    alice: events.find((event) => event.data.amount === 20)!,
  };
}

function leaks(serialized: string, who: "bob" | "alice") {
  const user = USERS[who];
  return (
    serialized.includes(user.id) ||
    serialized.includes(user.name) ||
    serialized.includes(emailOf(user.id))
  );
}

function assertEventFor(
  event: PublishedEvent,
  who: "bob" | "alice",
  hidden: boolean,
  label: string,
) {
  if (hidden) {
    assert.equal(leaks(event.raw, who), false, `${label}: ${event.raw}`);
    assert.equal("bidderId" in event.data, false, label);
    assert.equal(event.data.bidderName, null, label);
    assert.equal(event.data.isAnonymous, true, label);
  } else {
    assert.equal(event.data.bidderId, USERS[who].id, label);
    assert.equal(event.data.bidderName, USERS[who].name, label);
    assert.equal(event.data.isAnonymous, false, label);
    assert.equal(event.raw.includes(emailOf(USERS[who].id)), false, label);
  }
}

for (const scenario of SCENARIOS) {
  test(`${scenario.key}: the bid:new payload carries only visible bidders`, async () => {
    const events = await bidNewEvents(scenario);
    assertEventFor(events.bob, "bob", scenario.bobHidden, "Bob's bid:new");
    assertEventFor(
      events.alice,
      "alice",
      scenario.aliceHidden,
      "Alice's bid:new",
    );

    const outbid = published.filter(
      (event) =>
        event.name === "bid:outbid" && event.data.itemId === scenario.itemId,
    );
    assert.equal(outbid.length, 1);
    assert.deepEqual(outbid[0].channels, [`private-user-${USERS.bob.id}`]);
    assert.equal(leaks(outbid[0].raw, "alice"), false, outbid[0].raw);
  });

  test(`${scenario.key}: a member who never bid sees only visible bidders`, async () => {
    const surfaces = await surfacesFor(scenario, "carol");

    for (const who of ["bob", "alice"] as const) {
      const hidden = who === "bob" ? scenario.bobHidden : scenario.aliceHidden;
      for (const [name, value] of Object.entries(surfaces)) {
        const serialized = JSON.stringify(value);
        if (hidden) {
          assert.equal(
            leaks(serialized, who),
            false,
            `${name} leaks ${who}: ${serialized}`,
          );
        }
        // Bid lists never carry e-mail addresses.
        assert.equal(serialized.includes(emailOf(USERS[who].id)), false, name);
      }
      if (!hidden) {
        const listed = surfaces.listBids.find(
          (bid) => bid.user?.id === USERS[who].id,
        );
        assert.ok(listed, `listBids names ${who}`);
        assert.equal(listed.isAnonymous, false);
        assert.ok(
          JSON.stringify(surfaces.itemPage.bids).includes(USERS[who].name),
        );
      }
    }

    // Hidden bids keep the client contract: no user, flagged anonymous.
    const hiddenCount =
      Number(scenario.bobHidden) + Number(scenario.aliceHidden);
    const anonymousRows = surfaces.listBids.filter(
      (bid) => bid.user === null && bid.isAnonymous,
    );
    assert.equal(anonymousRows.length, hiddenCount);
    assert.equal(surfaces.listBids.length, 2);

    const expectedHighest = scenario.aliceHidden ? null : USERS.alice.id;
    assert.equal(surfaces.getItem.item.highestBidderId, expectedHighest);
    assert.equal(surfaces.itemPage.item.highestBidderId, expectedHighest);
    assert.equal(surfaces.listItems.highestBidderId, expectedHighest);
    assert.equal(surfaces.listPage.highestBidderId, expectedHighest);
    assert.equal(surfaces.sidebar.highestBidderId, expectedHighest);
    assert.equal(surfaces.dashboard, null);
  });

  test(`${scenario.key}: the outbid member does not learn a hidden top bidder`, async () => {
    const surfaces = await surfacesFor(scenario, "bob");
    if (scenario.aliceHidden) {
      for (const [name, value] of Object.entries(surfaces)) {
        const serialized = JSON.stringify(value);
        assert.equal(
          leaks(serialized, "alice"),
          false,
          `${name} leaks alice: ${serialized}`,
        );
      }
    }
    const expectedHighest = scenario.aliceHidden ? null : USERS.alice.id;
    assert.equal(surfaces.getItem.item.highestBidderId, expectedHighest);
    assert.equal(surfaces.listItems.highestBidderId, expectedHighest);
    assert.equal(surfaces.dashboard?.highestBidderId, expectedHighest);
  });

  test(`${scenario.key}: the highest bidder is told they lead and sees no hidden rival`, async () => {
    const surfaces = await surfacesFor(scenario, "alice");
    if (scenario.bobHidden) {
      for (const [name, value] of Object.entries(surfaces)) {
        const serialized = JSON.stringify(value);
        assert.equal(
          leaks(serialized, "bob"),
          false,
          `${name} leaks bob: ${serialized}`,
        );
      }
    }
    assert.equal(surfaces.getItem.item.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.itemPage.item.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.listItems.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.listPage.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.sidebar.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.dashboard?.highestBidderId, USERS.alice.id);
  });

  test(`${scenario.key}: the item owner still sees every bidder`, async () => {
    const surfaces = await surfacesFor(scenario, "owner");
    for (const who of ["bob", "alice"] as const) {
      const user = USERS[who];
      for (const bids of [
        surfaces.listBids,
        surfaces.getItem.bids,
        surfaces.itemPage.bids,
      ] as { user: { id: string; name: string | null } | null }[][]) {
        assert.ok(
          bids.some(
            (bid) => bid.user?.id === user.id && bid.user.name === user.name,
          ),
          `owner sees ${who}`,
        );
      }
      // Names, not contact details, while the item is open.
      for (const [name, value] of Object.entries(surfaces)) {
        assert.equal(
          JSON.stringify(value).includes(emailOf(user.id)),
          false,
          name,
        );
      }
    }
    assert.equal(surfaces.getItem.item.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.itemPage.item.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.listItems.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.listPage.highestBidderId, USERS.alice.id);
    assert.equal(surfaces.sidebar.highestBidderId, USERS.alice.id);
  });
}

// ----------------------------------------------------------------------------
// Legacy ITEM_CHOICE auctions
// ----------------------------------------------------------------------------

/** Prisma's error for a stored value the enum does not list. */
function isInvalidEnumValue(error: unknown): boolean {
  return (
    (error as { code?: string }).code === "P2023" &&
    String((error as Error).message).includes(
      "Value 'ITEM_CHOICE' not found in enum 'BidderVisibility'",
    )
  );
}

test("ITEM_CHOICE: Prisma refuses the stored mode, so the API fails closed without a bidder", async () => {
  const query = { id: LEGACY.auctionId, itemId: LEGACY.itemId };
  const viewerId = USERS.carol.id;
  const bidder = LEGACY.bidder;
  const responses = [
    await call(services.itemRoute, "GET", query, viewerId),
    await call(services.bidsRoute, "GET", query, viewerId),
    await call(services.itemsRoute, "GET", { id: LEGACY.auctionId }, viewerId),
    await call(services.bidsRoute, "POST", query, viewerId, { amount: 50 }),
  ];
  for (const response of responses) {
    assert.equal(response.status, 500);
    const serialized = JSON.stringify(response.body);
    assert.equal(serialized.includes(bidder.id), false, serialized);
    assert.equal(serialized.includes(bidder.name), false, serialized);
    assert.equal(serialized.includes(emailOf(bidder.id)), false, serialized);
  }

  // The bid was refused before anything was stored or published.
  assert.equal(
    await services.prisma.bid.count({
      where: { auctionItemId: LEGACY.itemId },
    }),
    1,
  );
  assert.equal(
    published.some((event) => event.data.itemId === LEGACY.itemId),
    false,
  );

  // The list readers fail the same way, and so does the dashboard of anyone
  // who bid on such an item.
  const { itemService, bidService } = services;
  await assert.rejects(
    itemService.getAuctionItemsForListPage(LEGACY.auctionId, viewerId),
    isInvalidEnumValue,
  );
  await assert.rejects(
    itemService.getAuctionItemsForSidebar(LEGACY.auctionId, viewerId),
    isInvalidEnumValue,
  );
  await assert.rejects(
    bidService.getUserBidItems(bidder.id),
    isInvalidEnumValue,
  );
});

test("ITEM_CHOICE: item page data given the stored mode hides the bidder from members", async () => {
  // The item page service takes the mode as a string and does not load the
  // auction row, so it applies the shared rule to the real bid rows.
  const pageData = (viewerId: string) =>
    services.itemService.getItemDetailPageData(
      LEGACY.itemId,
      LEGACY.auctionId,
      viewerId,
      "ITEM_CHOICE",
      false,
      null,
    );
  const bidder = LEGACY.bidder;

  const member = await pageData(USERS.carol.id);
  assert.ok(member);
  const serialized = JSON.stringify({ item: member.item, bids: member.bids });
  assert.equal(serialized.includes(bidder.id), false, serialized);
  assert.equal(serialized.includes(bidder.name), false, serialized);
  assert.deepEqual(
    member.bids.map((bid) => [bid.user, bid.isAnonymous]),
    [[null, true]],
  );
  assert.equal(member.item.highestBidderId, null);

  const owner = await pageData(USERS.owner.id);
  assert.ok(owner);
  assert.deepEqual(owner.bids[0].user, { id: bidder.id, name: bidder.name });
  assert.equal(owner.item.highestBidderId, bidder.id);

  const self = await pageData(bidder.id);
  assert.ok(self);
  assert.equal(self.item.highestBidderId, bidder.id);
  assert.equal(self.isHighestBidder, true);
});
