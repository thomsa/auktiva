import { prisma } from "@/lib/prisma";
import { getAbsolutePublicUrl, getPublicUrl } from "@/lib/storage";
import { queueNewItemEmails } from "@/lib/email/service";
import * as notificationService from "./notification.service";
import { Events } from "@/lib/realtime";
import { runInBackground } from "@/lib/realtime/background";
import { publishToAuction } from "./realtime-channel.service";
import { createLogger } from "@/lib/logger";
import type { ItemCreatedEvent } from "@/lib/realtime/events";
import type { AuctionItem, AuctionMember } from "@/generated/prisma/client";
import { isResultItemEnded } from "@/lib/results-summary";
import { isItemVisibleTo, visibleItemsWhere } from "./item-visibility";
import { runWithConcurrency } from "@/lib/utils/bounded-concurrency";
import {
  isBidderIdentityHidden,
  redactHighestBidderId,
  redactListedHighestBidderId,
  redactListedItemBidderIds,
  toMemberViewBid,
} from "@/lib/bidder-visibility";
import { LADDER_LENGTH, type AuctionItemLadderFields } from "@/lib/ladder-bid";
import { assignLotNumbers } from "@/lib/lot-number";

const logger = createLogger("item-service");

// ============================================================================
// Types
// ============================================================================

export interface ItemListItem extends AuctionItemLadderFields {
  id: string;
  name: string;
  description: string | null;
  currencyCode: string;
  startingBid: number;
  currentBid: number | null;
  endDate: string | null;
  createdAt: string;
  creatorId: string;
  isPublished: boolean;
  thumbnailUrl: string | null;
  highestBidderId: string | null;
  userHasBid: boolean;
  currency: {
    symbol: string;
  };
  _count: {
    bids: number;
  };
}

export interface ItemSidebarItem {
  id: string;
  name: string;
  currentBid: number | null;
  startingBid: number;
  thumbnailUrl: string | null;
  endDate: string | null;
  createdAt: string;
  highestBidderId: string | null;
  userHasBid: boolean;
  currency: {
    symbol: string;
  };
}

export interface CreateItemInput {
  name: string;
  description?: string | null;
  currencyCode: string;
  startingBid?: number;
  minBidIncrement?: number;
  minBidConstraint?: Record<string, unknown>;
  minBidNormalized?: number;
  minIncrementNormalized?: number;
  bidderAnonymous?: boolean;
  endDate?: string | null;
  isPublished?: boolean;
  discussionsEnabled?: boolean;
  isEditableByAdmin?: boolean;
  antiSnipeEnabled?: boolean;
  antiSnipeThresholdSeconds?: number;
  antiSnipeExtensionSeconds?: number;
}

export interface UpdateItemInput {
  name?: string;
  description?: string | null;
  currencyCode?: string | null;
  startingBid?: number;
  minBidIncrement?: number;
  minBidConstraint?: Record<string, unknown> | null;
  minBidNormalized?: number | null;
  minIncrementNormalized?: number | null;
  bidderAnonymous?: boolean;
  endDate?: string | null;
  isPublished?: boolean;
  discussionsEnabled?: boolean;
  isEditableByAdmin?: boolean;
  antiSnipeEnabled?: boolean;
  antiSnipeThresholdSeconds?: number;
  antiSnipeExtensionSeconds?: number;
}

export interface ItemWithDetails extends AuctionItem {
  currency: {
    code: string;
    name: string;
    symbol: string;
  };
  creator: {
    id: string;
    name: string | null;
    email: string;
  };
}

export interface ItemDetailForPage {
  id: string;
  name: string;
  description: string | null;
  currencyCode: string;
  currency: {
    code: string;
    name: string;
    symbol: string;
  };
  startingBid: number;
  minBidIncrement: number;
  currentBid: number | null;
  highestBidderId: string | null;
  bidderAnonymous: boolean;
  endDate: string | null;
  createdAt: string;
  isPublished: boolean;
  antiSnipeEnabled: boolean;
  antiSnipeThresholdSeconds: number;
  antiSnipeExtensionSeconds: number;
  creator: {
    id: string;
    name: string | null;
    email: string;
  };
}

export interface BidForDisplay {
  id: string;
  amount: number;
  normalizedAmount: number | null;
  enteredRepresentation: unknown;
  currencyProfile: {
    id: string;
    symbol: string;
    inputMode: "SCALAR" | "DENOMINATION";
    fractionMode: "INTEGER_ONLY" | "DECIMAL";
    precision: number;
    denominationConfig: unknown;
  } | null;
  createdAt: string;
  isAnonymous: boolean;
  user: {
    id: string;
    name: string | null;
  } | null;
}

export interface DiscussionForDisplay {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  parentId: string | null;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  replies: DiscussionForDisplay[];
}

export interface ItemDetailPageData {
  item: ItemDetailForPage & {
    updatedAt: string;
    creatorId: string;
    discussionsEnabled: boolean;
  };
  bids: BidForDisplay[];
  images: { id: string; url: string; publicUrl: string; order: number }[];
  discussions: DiscussionForDisplay[];
  isHighestBidder: boolean;
  canBid: boolean;
  canEdit: boolean;
  isItemOwner: boolean;
  winnerEmail: string | null;
  lotNumber: number | null;
}

// ============================================================================
// Bid visibility
// ============================================================================

/** A bid row as the bid readers load it (user id and name only). */
type BidRowForDisplay = Omit<BidForDisplay, "createdAt" | "user"> & {
  createdAt: Date;
  user: { id: string; name: string | null } | null;
};

interface BidDisplayContext {
  isItemOwner: boolean;
  bidderVisibility: string;
  itemBidderAnonymous: boolean;
}

/**
 * Serialize a bid for one viewer. The item owner sees every bidder with the
 * stored per-bid flag; everyone else gets `user: null, isAnonymous: true`
 * when `isBidderIdentityHidden` hides the bidder, and the named bidder with
 * `isAnonymous: false` otherwise.
 */
function toBidForDisplay(
  bid: BidRowForDisplay,
  context: BidDisplayContext,
): BidForDisplay {
  const base = {
    id: bid.id,
    amount: bid.amount,
    normalizedAmount: bid.normalizedAmount,
    enteredRepresentation: bid.enteredRepresentation,
    currencyProfile: bid.currencyProfile,
    createdAt: bid.createdAt.toISOString(),
  };

  if (!bid.user) {
    return { ...base, isAnonymous: true, user: null };
  }

  if (context.isItemOwner) {
    return { ...base, isAnonymous: bid.isAnonymous, user: bid.user };
  }

  const hidden = isBidderIdentityHidden({
    bidderVisibility: context.bidderVisibility,
    bidIsAnonymous: bid.isAnonymous,
    itemBidderAnonymous: context.itemBidderAnonymous,
  });
  return hidden
    ? { ...base, isAnonymous: true, user: null }
    : { ...base, isAnonymous: false, user: bid.user };
}

// ============================================================================
// Query Functions
// ============================================================================

/**
 * Get item by ID with currency and creator
 */
export async function getItemById(
  itemId: string,
): Promise<ItemWithDetails | null> {
  return prisma.auctionItem.findUnique({
    where: { id: itemId },
    include: {
      currency: true,
      creator: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}

/**
 * Get item for detail page (basic)
 */
export async function getItemForDetailPage(
  itemId: string,
  /** When given, an item from another auction is treated as missing. */
  auctionId?: string,
): Promise<ItemDetailForPage | null> {
  const item = await prisma.auctionItem.findUnique({
    where: { id: itemId },
    include: {
      currency: true,
      creator: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (!item) return null;
  if (auctionId !== undefined && item.auctionId !== auctionId) return null;

  return {
    id: item.id,
    name: item.name,
    description: item.description,
    currencyCode: item.currencyCode,
    currency: item.currency,
    startingBid: item.startingBid,
    minBidIncrement: item.minBidIncrement,
    currentBid: item.currentBid,
    highestBidderId: item.highestBidderId,
    bidderAnonymous: item.bidderAnonymous,
    endDate: item.endDate?.toISOString() || null,
    createdAt: item.createdAt.toISOString(),
    isPublished: item.isPublished,
    antiSnipeEnabled: item.antiSnipeEnabled,
    antiSnipeThresholdSeconds: item.antiSnipeThresholdSeconds,
    antiSnipeExtensionSeconds: item.antiSnipeExtensionSeconds,
    creator: item.creator,
  };
}

/**
 * Get comprehensive item data for detail page
 */
export async function getItemDetailPageData(
  itemId: string,
  auctionId: string,
  viewerId: string,
  bidderVisibility: string,
  isViewerAdmin: boolean,
  /** Ends the item when it has no end date of its own. */
  auctionEndDate: Date | string | null = null,
): Promise<ItemDetailPageData | null> {
  const item = await prisma.auctionItem.findUnique({
    where: { id: itemId },
    include: {
      currency: true,
      creator: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (!item || item.auctionId !== auctionId) return null;

  // Check if user can view this item (must be published or creator)
  if (!isItemVisibleTo(item, viewerId)) {
    return null;
  }

  // Get bids with user info
  const bidsRaw = await prisma.bid.findMany({
    where: { auctionItemId: itemId },
    include: {
      currencyProfile: {
        select: {
          id: true,
          symbol: true,
          inputMode: true,
          fractionMode: true,
          precision: true,
          denominationConfig: true,
        },
      },
      user: {
        select: { id: true, name: true },
      },
    },
    orderBy: { amount: "desc" },
  });

  // Check if item has ended (its own end date, else the auction's)
  const isItemEnded = isResultItemEnded(item.endDate, auctionEndDate);
  const isItemOwner = item.creatorId === viewerId;
  const highestBid = bidsRaw[0] || null;

  // Get winner email only if item ended and viewer is item owner
  let winnerEmail: string | null = null;
  if (isItemEnded && isItemOwner && highestBid) {
    winnerEmail = await findBidderEmail(highestBid.userId);
  }

  // Filter user info based on visibility settings
  const bids: BidForDisplay[] = bidsRaw.map((bid) =>
    toBidForDisplay(bid, {
      isItemOwner,
      bidderVisibility,
      itemBidderAnonymous: item.bidderAnonymous,
    }),
  );

  // Get item images
  const images = await prisma.auctionItemImage.findMany({
    where: { auctionItemId: itemId },
    orderBy: { order: "asc" },
  });

  // Get discussions as threaded tree
  const allDiscussions = await prisma.itemDiscussion.findMany({
    where: { auctionItemId: itemId },
    orderBy: { createdAt: "asc" },
    include: {
      user: {
        select: { id: true, name: true, image: true },
      },
    },
  });

  // Build threaded tree structure
  const discussionMap = new Map<string, DiscussionForDisplay>();
  const topLevelDiscussions: DiscussionForDisplay[] = [];

  for (const d of allDiscussions) {
    discussionMap.set(d.id, {
      id: d.id,
      content: d.content,
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
      isEdited: d.updatedAt > d.createdAt,
      parentId: d.parentId,
      user: d.user,
      replies: [],
    });
  }

  for (const d of allDiscussions) {
    const discussion = discussionMap.get(d.id)!;
    if (d.parentId) {
      const parent = discussionMap.get(d.parentId);
      if (parent) {
        parent.replies.push(discussion);
      }
    } else {
      topLevelDiscussions.push(discussion);
    }
  }

  // Sort top-level by newest first
  topLevelDiscussions.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const isHighestBidder = item.highestBidderId === viewerId;
  const canEdit = isItemOwner || (isViewerAdmin && item.isEditableByAdmin);
  const canBid = !isItemOwner && !isItemEnded;
  const lotNumber = await getItemLotNumber(itemId);

  return {
    item: {
      id: item.id,
      name: item.name,
      description: item.description,
      currencyCode: item.currencyCode,
      currency: item.currency,
      startingBid: item.startingBid,
      minBidIncrement: item.minBidIncrement,
      currentBid: item.currentBid,
      // Reveals no more than this viewer's bid list does.
      highestBidderId: redactHighestBidderId(
        item.highestBidderId,
        viewerId,
        bids,
      ),
      bidderAnonymous: item.bidderAnonymous,
      endDate: item.endDate?.toISOString() || null,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      isPublished: item.isPublished,
      antiSnipeEnabled: item.antiSnipeEnabled,
      antiSnipeThresholdSeconds: item.antiSnipeThresholdSeconds,
      antiSnipeExtensionSeconds: item.antiSnipeExtensionSeconds,
      creatorId: item.creatorId,
      creator: item.creator,
      discussionsEnabled: item.discussionsEnabled,
    },
    bids,
    images: images.map((img) => ({
      id: img.id,
      url: img.url,
      publicUrl: getPublicUrl(img.url),
      order: img.order,
    })),
    discussions: topLevelDiscussions,
    isHighestBidder,
    canBid,
    canEdit,
    isItemOwner,
    winnerEmail,
    lotNumber,
  };
}

/**
 * Get item data for edit page
 */
export async function getItemForEditPage(
  itemId: string,
  auctionId: string,
  viewerId: string,
  isViewerAdmin: boolean,
) {
  const item = await prisma.auctionItem.findUnique({
    where: { id: itemId },
    include: {
      _count: {
        select: { bids: true },
      },
    },
  });

  if (!item || item.auctionId !== auctionId) return null;

  const isCreator = item.creatorId === viewerId;
  const canEdit = isCreator || (isViewerAdmin && item.isEditableByAdmin);

  // Get item images
  const images = await prisma.auctionItemImage.findMany({
    where: { auctionItemId: itemId },
    orderBy: { order: "asc" },
  });

  return {
    item: {
      id: item.id,
      name: item.name,
      description: item.description,
      currencyCode: item.currencyCode,
      startingBid: item.startingBid,
      minBidIncrement: item.minBidIncrement,
      bidderAnonymous: item.bidderAnonymous,
      endDate: item.endDate?.toISOString() || null,
      currentBid: item.currentBid,
      isPublished: item.isPublished,
      discussionsEnabled: item.discussionsEnabled,
      isEditableByAdmin: item.isEditableByAdmin,
      antiSnipeEnabled: item.antiSnipeEnabled,
      antiSnipeThresholdSeconds: item.antiSnipeThresholdSeconds,
      antiSnipeExtensionSeconds: item.antiSnipeExtensionSeconds,
    },
    hasBids: item._count.bids > 0,
    canEdit,
    isItemOwner: isCreator,
    images: images.map((img) => ({
      id: img.id,
      url: img.url,
      publicUrl: getPublicUrl(img.url),
      order: img.order,
    })),
  };
}

/**
 * Get the items of an auction the viewer may see (published, or their own
 * drafts), with the highest bidder and recorded winner ids redacted for the
 * viewer
 */
export async function getAuctionItems(
  auctionId: string,
  viewerId: string,
): Promise<AuctionItem[]> {
  const items = await prisma.auctionItem.findMany({
    where: { auctionId, ...visibleItemsWhere(viewerId) },
    include: {
      currency: true,
      creator: {
        select: { id: true, name: true, email: true },
      },
      _count: {
        select: { bids: true },
      },
      auction: { select: { bidderVisibility: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return items.map(({ auction, ...item }) =>
    redactListedItemBidderIds(item, viewerId, auction.bidderVisibility),
  );
}

/**
 * Get items for auction list page with user bid status
 * Only shows published items OR items created by the user
 */
export async function getAuctionItemsForListPage(
  auctionId: string,
  userId: string,
): Promise<ItemListItem[]> {
  const items = await prisma.auctionItem.findMany({
    where: {
      auctionId,
      ...visibleItemsWhere(userId),
    },
    include: {
      currency: {
        select: { symbol: true },
      },
      images: {
        orderBy: { order: "asc" },
        take: 1,
      },
      _count: {
        select: { bids: true },
      },
      auction: { select: { bidderVisibility: true } },
      bids: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: LADDER_LENGTH,
        select: {
          id: true,
          amount: true,
          enteredRepresentation: true,
          currencyProfileId: true,
          createdAt: true,
          isAnonymous: true,
          userId: true,
          user: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const lotNumbers = assignLotNumbers(items);

  // Get items user has bid on
  const userBids = await prisma.bid.findMany({
    where: {
      userId,
      auctionItem: { auctionId },
    },
    select: { auctionItemId: true },
    distinct: ["auctionItemId"],
  });

  const userBidItemIds = new Set(userBids.map((b) => b.auctionItemId));

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    currencyCode: item.currencyCode,
    startingBid: item.startingBid,
    currentBid: item.currentBid,
    highestBidderId: redactListedHighestBidderId(item.highestBidderId, userId, {
      isItemOwner: item.creatorId === userId,
      bidderVisibility: item.auction.bidderVisibility,
      itemBidderAnonymous: item.bidderAnonymous,
    }),
    userHasBid: userBidItemIds.has(item.id),
    endDate: item.endDate?.toISOString() || null,
    createdAt: item.createdAt.toISOString(),
    creatorId: item.creatorId,
    isPublished: item.isPublished,
    thumbnailUrl: item.images[0]?.url ? getPublicUrl(item.images[0].url) : null,
    currency: {
      symbol: item.currency.symbol,
    },
    _count: item._count,
    lotNumber: lotNumbers.get(item.id) ?? null,
    lastBidAt: item.bids[0]?.createdAt.toISOString() ?? null,
    lastBids: item.bids.map((bid) =>
      toMemberViewBid(
        bid,
        {
          bidderVisibility: item.auction.bidderVisibility,
          itemBidderAnonymous: item.bidderAnonymous,
        },
        userId,
      ),
    ),
  }));
}

export async function getItemLotNumber(itemId: string): Promise<number | null> {
  const item = await prisma.auctionItem.findUnique({
    where: { id: itemId },
    select: { auctionId: true, isPublished: true },
  });
  if (!item?.isPublished) return null;

  const publishedItems = await prisma.auctionItem.findMany({
    where: { auctionId: item.auctionId, isPublished: true },
    select: { id: true, isPublished: true, announcedAt: true, createdAt: true },
  });
  return assignLotNumbers(publishedItems).get(itemId) ?? null;
}

/**
 * Get items for sidebar display
 * Only shows published items OR items created by the user
 */
export async function getAuctionItemsForSidebar(
  auctionId: string,
  userId: string,
): Promise<ItemSidebarItem[]> {
  const items = await prisma.auctionItem.findMany({
    where: {
      auctionId,
      ...visibleItemsWhere(userId),
    },
    select: {
      id: true,
      name: true,
      currentBid: true,
      startingBid: true,
      endDate: true,
      createdAt: true,
      creatorId: true,
      highestBidderId: true,
      bidderAnonymous: true,
      auction: { select: { bidderVisibility: true } },
      currency: {
        select: { symbol: true },
      },
      images: {
        select: { url: true },
        orderBy: { order: "asc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "asc" },
  });

  // Get user's bids
  const userBids = await prisma.bid.findMany({
    where: {
      userId,
      auctionItem: { auctionId },
    },
    select: { auctionItemId: true },
    distinct: ["auctionItemId"],
  });

  const userBidItemIds = new Set(userBids.map((b) => b.auctionItemId));

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    currentBid: item.currentBid,
    startingBid: item.startingBid,
    endDate: item.endDate?.toISOString() || null,
    createdAt: item.createdAt.toISOString(),
    creatorId: item.creatorId,
    highestBidderId: redactListedHighestBidderId(item.highestBidderId, userId, {
      isItemOwner: item.creatorId === userId,
      bidderVisibility: item.auction.bidderVisibility,
      itemBidderAnonymous: item.bidderAnonymous,
    }),
    thumbnailUrl: item.images[0]?.url ? getPublicUrl(item.images[0].url) : null,
    userHasBid: userBidItemIds.has(item.id),
    currency: item.currency,
  }));
}

/**
 * Get bids for an item with visibility filtering
 */
export async function getItemBidsForDisplay(
  itemId: string,
  viewerId: string,
  itemCreatorId: string,
  bidderVisibility: string,
  /** The item's deprecated `bidderAnonymous` flag. */
  itemBidderAnonymous: boolean,
): Promise<BidForDisplay[]> {
  const bidsRaw = await prisma.bid.findMany({
    where: { auctionItemId: itemId },
    include: {
      currencyProfile: {
        select: {
          id: true,
          symbol: true,
          inputMode: true,
          fractionMode: true,
          precision: true,
          denominationConfig: true,
        },
      },
      user: {
        select: { id: true, name: true },
      },
    },
    orderBy: { amount: "desc" },
  });

  const context: BidDisplayContext = {
    isItemOwner: itemCreatorId === viewerId,
    bidderVisibility,
    itemBidderAnonymous,
  };
  return bidsRaw.map((bid) => toBidForDisplay(bid, context));
}

/**
 * Get winner email for ended item (only for item owner). An item without
 * its own end date ends with the auction.
 */
export async function getItemWinnerEmail(
  itemId: string,
  viewerId: string,
  itemCreatorId: string,
  itemEndDate: Date | string | null,
  auctionEndDate: Date | string | null,
): Promise<string | null> {
  const isItemEnded = isResultItemEnded(itemEndDate, auctionEndDate);
  const isItemOwner = itemCreatorId === viewerId;

  if (!isItemEnded || !isItemOwner) return null;

  const highestBid = await prisma.bid.findFirst({
    where: { auctionItemId: itemId },
    orderBy: { amount: "desc" },
    select: { userId: true },
  });

  return findBidderEmail(highestBid?.userId ?? null);
}

async function findBidderEmail(userId: string | null): Promise<string | null> {
  if (!userId) return null;
  const bidder = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  return bidder?.email || null;
}

/**
 * Get item images
 */
export async function getItemImages(itemId: string) {
  const images = await prisma.auctionItemImage.findMany({
    where: { auctionItemId: itemId },
    orderBy: { order: "asc" },
  });

  return images.map((img) => ({
    id: img.id,
    url: img.url,
    publicUrl: getPublicUrl(img.url),
    order: img.order,
  }));
}

// ============================================================================
// Mutation Functions
// ============================================================================

/**
 * Create a new item
 */
export async function createItem(
  auctionId: string,
  creatorId: string,
  input: CreateItemInput,
) {
  const item = await prisma.auctionItem.create({
    data: {
      auctionId,
      name: input.name,
      description: input.description || null,
      currencyCode: input.currencyCode,
      startingBid: input.startingBid || 0,
      minBidIncrement: input.minBidIncrement || 1,
      minBidConstraint: (input.minBidConstraint ?? null) as never,
      minBidNormalized: input.minBidNormalized ?? null,
      minIncrementNormalized: input.minIncrementNormalized ?? null,
      bidderAnonymous: input.bidderAnonymous || false,
      endDate: input.endDate ? new Date(input.endDate) : null,
      isPublished: input.isPublished ?? false,
      isEditableByAdmin: input.isEditableByAdmin ?? false,
      antiSnipeEnabled: input.antiSnipeEnabled ?? false,
      antiSnipeThresholdSeconds: input.antiSnipeThresholdSeconds ?? 300,
      antiSnipeExtensionSeconds: input.antiSnipeExtensionSeconds ?? 300,
      creatorId,
      lastUpdatedById: creatorId,
    },
    include: {
      currency: true,
      creator: {
        select: { id: true, name: true, email: true },
      },
      images: {
        orderBy: { order: "asc" },
        take: 1,
        select: { url: true },
      },
      _count: {
        select: { bids: true },
      },
    },
  });

  // A draft is announced later, when it is first published.
  if (item.isPublished) {
    await announceItemIfFirstPublished(item.id);
  }

  return item;
}

/**
 * Tells the auction's members (except the item's creator) about a newly
 * published item: e-mails, in-app notifications and an `item:created` event
 * on the private auction channel, which every member can subscribe to.
 *
 * Runs once per item. The first caller to find the item published and not
 * yet announced records `announcedAt` in one conditional update, so
 * concurrent publish requests cannot both announce it, and an item that is
 * unpublished and published again is not announced again. A draft is never
 * announced, nor an item unpublished between the claim and the send.
 *
 * Never throws: once claimed, a failure is logged and the item stays marked
 * as announced rather than risking a second announcement.
 *
 * @returns true when this call announced the item
 */
export async function announceItemIfFirstPublished(
  itemId: string,
): Promise<boolean> {
  try {
    const claim = await prisma.auctionItem.updateMany({
      where: { id: itemId, isPublished: true, announcedAt: null },
      data: { announcedAt: new Date() },
    });
    if (claim.count !== 1) return false;
  } catch (err) {
    logger.error(
      { itemId, error: err instanceof Error ? err.message : String(err) },
      "Failed to claim new item announcement",
    );
    return false;
  }

  try {
    const item = await prisma.auctionItem.findUnique({
      where: { id: itemId },
      include: {
        auction: { select: { name: true } },
        creator: { select: { name: true } },
        images: {
          orderBy: { order: "asc" },
          take: 1,
          select: { url: true },
        },
      },
    });
    if (!item) return true;
    if (!item.isPublished) {
      // Unpublished again since the claim: send nothing and give the claim
      // back, so the item is announced when it is next published. Only this
      // call set announcedAt (the claim required it to be empty), and the
      // condition leaves it alone if the item was published again meanwhile.
      await prisma.auctionItem.updateMany({
        where: { id: itemId, isPublished: false },
        data: { announcedAt: null },
      });
      return false;
    }

    const { auctionId, creatorId } = item;

    const firstImagePath = item.images[0]?.url;
    const firstImageUrl = firstImagePath ? getPublicUrl(firstImagePath) : null;
    const firstImageEmailUrl = firstImagePath
      ? getAbsolutePublicUrl(
          firstImagePath,
          process.env.NEXT_PUBLIC_APP_URL || "https://www.auktiva.org",
        )
      : null;

    // Queue new item notification emails (await to ensure it completes on serverless)
    await queueNewItemEmails({
      itemId: item.id,
      itemName: item.name,
      itemDescription: item.description,
      itemImageUrl: firstImageEmailUrl,
      auctionId,
      auctionName: item.auction.name || "Auction",
      creatorId,
    });

    // Send in-app notifications to all auction members (except creator)
    await sendNewItemNotifications(
      auctionId,
      creatorId,
      item.name,
      item.description,
      firstImageUrl,
      item.id,
    );

    // Publish realtime event for new item (private auction channel - members only)
    const itemCreatedEvent: ItemCreatedEvent = {
      itemId: item.id,
      auctionId,
      name: item.name,
      creatorId,
      creatorName: item.creator.name || "Unknown",
      thumbnailUrl: firstImageUrl,
      startingBid: item.startingBid,
      currencyCode: item.currencyCode,
    };
    runInBackground(
      () => publishToAuction(auctionId, Events.ITEM_CREATED, itemCreatedEvent),
      "item:created publish",
    );
  } catch (err) {
    logger.error(
      { itemId, error: err instanceof Error ? err.message : String(err) },
      "Failed to announce new item",
    );
  }

  return true;
}

/** The most item announcements one bulk request runs at the same time. */
export const BULK_ANNOUNCE_CONCURRENCY = 4;

/**
 * Announces items a bulk request published, after the response is sent.
 *
 * Each item goes through `announceItemIfFirstPublished`, so it is still
 * announced at most once. At most `BULK_ANNOUNCE_CONCURRENCY` run at a time,
 * so a large batch neither delays the request nor floods the mail provider
 * and database. On Vercel the work is kept alive with `waitUntil`; a failure
 * is logged and the other items are still announced.
 *
 * @param itemIds - Items the request set to published
 * @param announce - Announces one item; tests replace it
 */
export function announceItemsInBackground(
  itemIds: readonly string[],
  announce: (itemId: string) => Promise<unknown> = announceItemIfFirstPublished,
): void {
  if (itemIds.length === 0) return;
  runInBackground(async () => {
    const results = await runWithConcurrency(
      itemIds,
      BULK_ANNOUNCE_CONCURRENCY,
      announce,
    );
    results.forEach((result, index) => {
      if (result.status === "rejected") {
        logger.error(
          {
            itemId: itemIds[index],
            error:
              result.reason instanceof Error
                ? result.reason.message
                : String(result.reason),
          },
          "Failed to announce new item",
        );
      }
    });
  }, "bulk item announcements");
}

/**
 * Send new item notifications to auction members
 */
async function sendNewItemNotifications(
  auctionId: string,
  creatorId: string,
  itemName: string,
  itemDescription: string | null,
  imageUrl: string | null,
  itemId: string,
) {
  try {
    const members = await prisma.auctionMember.findMany({
      where: {
        auctionId,
        userId: { not: creatorId },
      },
      select: { userId: true },
    });

    await Promise.all(
      members.map((member) =>
        notificationService.notifyNewItem(
          member.userId,
          itemName,
          itemDescription,
          imageUrl,
          auctionId,
          itemId,
        ),
      ),
    );
  } catch (err) {
    console.error("Failed to send new item notifications:", err);
  }
}

/**
 * Update an item
 */
export async function updateItem(
  itemId: string,
  input: UpdateItemInput,
  hasBids: boolean,
  updatedById: string,
) {
  const updateData: Record<string, unknown> = {
    lastUpdatedById: updatedById,
  };

  // Always allowed updates
  if (input.name !== undefined) updateData.name = input.name;
  if (input.description !== undefined)
    updateData.description = input.description;
  if (input.minBidIncrement !== undefined)
    updateData.minBidIncrement = input.minBidIncrement;
  if (input.minBidConstraint !== undefined) {
    updateData.minBidConstraint = input.minBidConstraint as never;
  }
  if (input.minBidNormalized !== undefined) {
    updateData.minBidNormalized = input.minBidNormalized;
  }
  if (input.minIncrementNormalized !== undefined) {
    updateData.minIncrementNormalized = input.minIncrementNormalized;
  }
  if (input.bidderAnonymous !== undefined)
    updateData.bidderAnonymous = input.bidderAnonymous;
  if (input.endDate !== undefined) {
    updateData.endDate = input.endDate ? new Date(input.endDate) : null;
  }
  if (input.discussionsEnabled !== undefined) {
    updateData.discussionsEnabled = input.discussionsEnabled;
  }
  if (input.isEditableByAdmin !== undefined) {
    updateData.isEditableByAdmin = input.isEditableByAdmin;
  }
  if (input.antiSnipeEnabled !== undefined) {
    updateData.antiSnipeEnabled = input.antiSnipeEnabled;
  }
  if (input.antiSnipeThresholdSeconds !== undefined) {
    updateData.antiSnipeThresholdSeconds = input.antiSnipeThresholdSeconds;
  }
  if (input.antiSnipeExtensionSeconds !== undefined) {
    updateData.antiSnipeExtensionSeconds = input.antiSnipeExtensionSeconds;
  }

  // Only allow these if no bids
  if (!hasBids) {
    if (input.currencyCode !== undefined && input.currencyCode !== null)
      updateData.currencyCode = input.currencyCode;
    if (input.startingBid !== undefined)
      updateData.startingBid = input.startingBid;
    // Can only unpublish if no bids (publishing is always allowed)
    if (input.isPublished !== undefined) {
      updateData.isPublished = input.isPublished;
    }
  } else {
    // With bids, can only publish (not unpublish)
    if (input.isPublished === true) {
      updateData.isPublished = true;
    }
  }

  const updated = await prisma.auctionItem.update({
    where: { id: itemId },
    data: updateData,
    include: {
      currency: true,
      creator: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  // Announces the item if this update published it for the first time
  if (updateData.isPublished === true) {
    await announceItemIfFirstPublished(itemId);
  }

  return updated;
}

/**
 * Delete an item
 */
export async function deleteItem(itemId: string): Promise<void> {
  await prisma.auctionItem.delete({
    where: { id: itemId },
  });
}

// ============================================================================
// Permission Helpers
// ============================================================================

/**
 * Check if user can edit an item
 * - Creator can always edit their own items
 * - Admins can only edit items where isEditableByAdmin is true OR they created the item
 */
export function canEditItem(
  userId: string,
  itemCreatorId: string,
  membership: AuctionMember | null,
  isEditableByAdmin: boolean = false,
): boolean {
  const isCreator = itemCreatorId === userId;
  if (isCreator) return true;

  const isAdmin = ["OWNER", "ADMIN"].includes(membership?.role || "");
  return isAdmin && isEditableByAdmin;
}

/**
 * Check if user can bid on an item
 */
export function canBidOnItem(
  userId: string,
  itemCreatorId: string,
  isEnded: boolean,
): boolean {
  return userId !== itemCreatorId && !isEnded;
}

/**
 * Check if item has ended: its own end date wins, otherwise it ends with
 * the auction (same rule as the bid API).
 */
export function isItemEnded(
  endDate: Date | string | null,
  auctionEndDate: Date | string | null,
  now: Date = new Date(),
): boolean {
  return isResultItemEnded(endDate, auctionEndDate, now);
}

/**
 * Get items for bulk editing - includes all editable fields
 */
export interface BulkEditItem {
  id: string;
  name: string;
  description: string | null;
  currencyCode: string;
  startingBid: number;
  minBidIncrement: number;
  isPublished: boolean;
  discussionsEnabled: boolean;
  isEditableByAdmin: boolean;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
  lastUpdatedById: string | null;
  lastUpdatedByName: string | null;
  auctionId: string;
  auctionName: string;
  thumbnailUrl: string | null;
  bidCount: number;
  currencySymbol: string;
  creatorId: string;
  creatorName: string | null;
  creatorEmail: string;
}

export async function getUserItemsForBulkEdit(
  userId: string,
): Promise<BulkEditItem[]> {
  const items = await prisma.auctionItem.findMany({
    where: {
      creatorId: userId,
      auction: {
        members: {
          some: { userId },
        },
      },
    },
    include: {
      auction: {
        select: {
          id: true,
          name: true,
        },
      },
      currency: {
        select: {
          symbol: true,
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      lastUpdatedBy: {
        select: {
          id: true,
          name: true,
        },
      },
      images: {
        orderBy: { order: "asc" },
        take: 1,
      },
      _count: {
        select: { bids: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    currencyCode: item.currencyCode,
    startingBid: item.startingBid,
    minBidIncrement: item.minBidIncrement,
    isPublished: item.isPublished,
    discussionsEnabled: item.discussionsEnabled,
    isEditableByAdmin: item.isEditableByAdmin,
    endDate: item.endDate?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    lastUpdatedById: item.lastUpdatedById,
    lastUpdatedByName: item.lastUpdatedBy?.name ?? null,
    auctionId: item.auction.id,
    auctionName: item.auction.name,
    thumbnailUrl: item.images[0]?.url ? getPublicUrl(item.images[0].url) : null,
    bidCount: item._count.bids,
    currencySymbol: item.currency.symbol,
    creatorId: item.creator.id,
    creatorName: item.creator.name,
    creatorEmail: item.creator.email,
  }));
}

/**
 * Bulk update multiple items
 */
export interface BulkUpdateInput {
  currencyCode?: string;
  startingBid?: number;
  minBidIncrement?: number;
  isPublished?: boolean;
  discussionsEnabled?: boolean;
  isEditableByAdmin?: boolean;
}

export interface BulkUpdateError {
  itemId: string;
  itemName: string;
  errorType: "notOwner" | "hasBids" | "unknown";
}

export interface BulkUpdateResult {
  updated: number;
  skipped: number;
  errors?: BulkUpdateError[];
}

export async function bulkUpdateItems(
  itemIds: string[],
  userId: string,
  input: BulkUpdateInput,
): Promise<BulkUpdateResult> {
  // Get items that belong to this user and check bid counts
  const items = await prisma.auctionItem.findMany({
    where: {
      id: { in: itemIds },
      creatorId: userId,
    },
    select: {
      id: true,
      name: true,
      _count: { select: { bids: true } },
    },
  });

  const updateData: Record<string, unknown> = {};
  let updated = 0;
  let skipped = 0;
  const errors: BulkUpdateError[] = [];
  const publishedIds: string[] = [];

  // Build update data based on what's allowed
  if (input.minBidIncrement !== undefined) {
    updateData.minBidIncrement = input.minBidIncrement;
  }
  if (input.discussionsEnabled !== undefined) {
    updateData.discussionsEnabled = input.discussionsEnabled;
  }
  if (input.isEditableByAdmin !== undefined) {
    updateData.isEditableByAdmin = input.isEditableByAdmin;
  }

  // For each item, apply updates based on whether it has bids
  for (const item of items) {
    const hasBids = item._count.bids > 0;
    const itemUpdateData = { ...updateData };

    // Only allow currency/startingBid/unpublish changes if no bids
    if (!hasBids) {
      if (input.currencyCode !== undefined) {
        itemUpdateData.currencyCode = input.currencyCode;
      }
      if (input.startingBid !== undefined) {
        itemUpdateData.startingBid = input.startingBid;
      }
      if (input.isPublished !== undefined) {
        itemUpdateData.isPublished = input.isPublished;
      }
    } else {
      // With bids, can only publish (not unpublish)
      if (input.isPublished === true) {
        itemUpdateData.isPublished = true;
      }
      // Skip items with bids if trying to change restricted fields
      if (
        input.currencyCode !== undefined ||
        input.startingBid !== undefined ||
        input.isPublished === false
      ) {
        errors.push({
          itemId: item.id,
          itemName: item.name,
          errorType: "hasBids",
        });
        skipped++;
        continue;
      }
    }

    if (Object.keys(itemUpdateData).length > 0) {
      await prisma.auctionItem.update({
        where: { id: item.id },
        data: itemUpdateData,
      });
      updated++;
      if (itemUpdateData.isPublished === true) {
        publishedIds.push(item.id);
      }
    }
  }

  // Announce the items this request published for the first time, after the
  // response is sent
  announceItemsInBackground(publishedIds);

  return { updated, skipped, errors: errors.length > 0 ? errors : undefined };
}

/**
 * Get items that an admin can edit in a specific auction
 * Returns items where isEditableByAdmin=true OR creatorId=userId
 */
export async function getAdminEditableItems(
  auctionId: string,
  userId: string,
): Promise<BulkEditItem[]> {
  const items = await prisma.auctionItem.findMany({
    where: {
      auctionId,
      OR: [{ isEditableByAdmin: true }, { creatorId: userId }],
    },
    include: {
      auction: {
        select: {
          id: true,
          name: true,
        },
      },
      currency: {
        select: {
          symbol: true,
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      lastUpdatedBy: {
        select: {
          id: true,
          name: true,
        },
      },
      images: {
        orderBy: { order: "asc" },
        take: 1,
      },
      _count: {
        select: { bids: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    currencyCode: item.currencyCode,
    startingBid: item.startingBid,
    minBidIncrement: item.minBidIncrement,
    isPublished: item.isPublished,
    discussionsEnabled: item.discussionsEnabled,
    isEditableByAdmin: item.isEditableByAdmin,
    endDate: item.endDate?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    lastUpdatedById: item.lastUpdatedById,
    lastUpdatedByName: item.lastUpdatedBy?.name ?? null,
    auctionId: item.auction.id,
    auctionName: item.auction.name,
    thumbnailUrl: item.images[0]?.url ? getPublicUrl(item.images[0].url) : null,
    bidCount: item._count.bids,
    currencySymbol: item.currency.symbol,
    creatorId: item.creator.id,
    creatorName: item.creator.name,
    creatorEmail: item.creator.email,
  }));
}

/**
 * Get items created by a user across all auctions they're a member of
 */
export async function getUserCreatedItems(userId: string) {
  const items = await prisma.auctionItem.findMany({
    where: {
      creatorId: userId,
      auction: {
        members: {
          some: { userId },
        },
      },
    },
    include: {
      auction: {
        select: {
          id: true,
          name: true,
          endDate: true,
        },
      },
      currency: {
        select: {
          symbol: true,
        },
      },
      images: {
        orderBy: { order: "asc" },
        take: 1,
      },
      bids: {
        orderBy: { amount: "desc" },
        take: 1,
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      _count: {
        select: { bids: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    auctionId: item.auction.id,
    auctionName: item.auction.name,
    auctionEndDate: item.auction.endDate?.toISOString() ?? null,
    currencySymbol: item.currency.symbol,
    startingBid: item.startingBid,
    currentBid: item.bids[0]?.amount ?? null,
    endDate: item.endDate?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
    thumbnailUrl: item.images[0]?.url ? getPublicUrl(item.images[0].url) : null,
    bidCount: item._count.bids,
    isPublished: item.isPublished,
    winner: item.bids[0]?.user
      ? {
          name: item.bids[0].user.name,
          email: item.bids[0].user.email,
        }
      : null,
  }));
}
