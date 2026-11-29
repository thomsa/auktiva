import type { ApiHandler } from "@/lib/api/types";
import type { ValidatedRequest } from "@/lib/api/middleware";
import {
  NotFoundError,
  ForbiddenError,
  BadRequestError,
} from "@/lib/api/errors";
import * as itemService from "@/lib/services/item.service";
import { isItemVisibleTo } from "@/lib/services/item-visibility";
import { isResultItemEnded } from "@/lib/results-summary";
import { redactHighestBidderId } from "@/lib/bidder-visibility";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// ============================================================================
// Schemas
// ============================================================================

export const createItemSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().max(2000).optional(),
  currencyCode: z.string().min(1, "Currency is required"),
  startingBid: z.number().min(0).optional(),
  minBidIncrement: z.number().min(0.01).optional(),
  minBidConstraint: z.record(z.string(), z.unknown()).optional(),
  minBidNormalized: z.number().min(0).optional(),
  minIncrementNormalized: z.number().min(0).optional(),
  bidderAnonymous: z.boolean().optional(),
  endDate: z.string().optional(),
  isPublished: z.boolean().optional(),
  commentsEnabled: z.boolean().optional(),
  discussionsEnabled: z.boolean().optional(),
  isEditableByAdmin: z.boolean().optional(),
  antiSnipeEnabled: z.boolean().optional(),
  antiSnipeThresholdSeconds: z.number().int().min(60).max(3600).optional(),
  antiSnipeExtensionSeconds: z.number().int().min(5).max(3600).optional(),
});

export const updateItemSchema = z.object({
  name: z.string().min(1, "Name is required").max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  currencyCode: z.string().length(3).nullable().optional(),
  startingBid: z.number().min(0).optional(),
  minBidIncrement: z.number().min(0.01).optional(),
  minBidConstraint: z.record(z.string(), z.unknown()).nullable().optional(),
  minBidNormalized: z.number().min(0).nullable().optional(),
  minIncrementNormalized: z.number().min(0).nullable().optional(),
  bidderAnonymous: z.boolean().optional(),
  endDate: z.string().nullable().optional(),
  isPublished: z.boolean().optional(),
  commentsEnabled: z.boolean().optional(),
  discussionsEnabled: z.boolean().optional(),
  isEditableByAdmin: z.boolean().optional(),
  antiSnipeEnabled: z.boolean().optional(),
  antiSnipeThresholdSeconds: z.number().int().min(60).max(3600).optional(),
  antiSnipeExtensionSeconds: z.number().int().min(5).max(3600).optional(),
});

export type CreateItemBody = z.infer<typeof createItemSchema>;
export type UpdateItemBody = z.infer<typeof updateItemSchema>;

// ============================================================================
// Handlers
// ============================================================================

/**
 * GET /api/auctions/[id]/items - List auction items
 */
export const listItems: ApiHandler = async (_req, res, ctx) => {
  const items = await itemService.getAuctionItems(
    ctx.params.id,
    ctx.session!.user.id,
  );
  res.status(200).json(items);
};

/**
 * POST /api/auctions/[id]/items - Create item
 */
export const createItem: ApiHandler = async (req, res, ctx) => {
  // Only OWNER, ADMIN, or CREATOR can add items
  if (!["OWNER", "ADMIN", "CREATOR"].includes(ctx.membership!.role)) {
    throw new ForbiddenError("Not authorized to add items");
  }

  const { validatedBody } = req as ValidatedRequest<CreateItemBody>;

  // Verify currency exists
  const currency = await prisma.currency.findUnique({
    where: { code: validatedBody.currencyCode },
  });

  if (!currency) {
    throw new BadRequestError("Invalid currency");
  }

  const item = await itemService.createItem(
    ctx.params.id,
    ctx.session!.user.id,
    validatedBody,
  );

  res.status(201).json(item);
};

/**
 * An ended item stays ended. True when the requested end date (a later
 * date, or clearing the date so the item follows a still-running auction)
 * would reopen an item that has ended under the bid API's rule.
 */
export function wouldReopenEndedItem(
  currentEndDate: Date | null,
  requestedEndDate: Date | null,
  auctionEndDate: Date | null,
  now: Date = new Date(),
): boolean {
  return (
    isResultItemEnded(currentEndDate, auctionEndDate, now) &&
    !isResultItemEnded(requestedEndDate, auctionEndDate, now)
  );
}

/**
 * GET /api/auctions/[id]/items/[itemId] - Get item details
 */
export const getItem: ApiHandler = async (_req, res, ctx) => {
  const auctionId = ctx.params.id;
  const itemId = ctx.params.itemId;

  // An item from another auction must not be read through this auction's
  // membership and visibility rules.
  const item = await itemService.getItemForDetailPage(itemId, auctionId);

  // A draft is only visible to its creator; to anyone else it does not exist.
  if (
    !item ||
    !isItemVisibleTo(
      { isPublished: item.isPublished, creatorId: item.creator.id },
      ctx.session!.user.id,
    )
  ) {
    throw new NotFoundError("Item not found");
  }

  // Get membership with auction for visibility settings
  const membership = await prisma.auctionMember.findUnique({
    where: {
      auctionId_userId: {
        auctionId,
        userId: ctx.session!.user.id,
      },
    },
    include: {
      auction: {
        select: { bidderVisibility: true, endDate: true },
      },
    },
  });

  if (!membership) {
    throw new ForbiddenError("Not a member of this auction");
  }

  // Get bids with visibility filtering
  const bids = await itemService.getItemBidsForDisplay(
    itemId,
    ctx.session!.user.id,
    item.creator.id,
    membership.auction.bidderVisibility,
    item.bidderAnonymous,
  );

  // Get winner email if applicable
  const winnerEmail = await itemService.getItemWinnerEmail(
    itemId,
    ctx.session!.user.id,
    item.creator.id,
    item.endDate,
    membership.auction.endDate,
  );

  res.status(200).json({
    item: {
      ...item,
      // Reveals no more than this viewer's bid list does.
      highestBidderId: redactHighestBidderId(
        item.highestBidderId,
        ctx.session!.user.id,
        bids,
      ),
    },
    bids,
    winnerEmail,
  });
};

/**
 * PATCH /api/auctions/[id]/items/[itemId] - Update item
 */
export const updateItem: ApiHandler = async (req, res, ctx) => {
  const auctionId = ctx.params.id;
  const itemId = ctx.params.itemId;

  // Get item with auction settings
  const item = await prisma.auctionItem.findUnique({
    where: { id: itemId },
    include: {
      _count: { select: { bids: true } },
      auction: {
        select: { endDate: true, itemEndMode: true },
      },
    },
  });

  if (!item || item.auctionId !== auctionId) {
    throw new NotFoundError("Item not found");
  }

  // Check permissions
  if (
    !itemService.canEditItem(
      ctx.session!.user.id,
      item.creatorId,
      ctx.membership!,
      item.isEditableByAdmin,
    )
  ) {
    throw new ForbiddenError("You don't have permission to edit this item");
  }

  const { validatedBody } = req as ValidatedRequest<UpdateItemBody>;

  // Validate isPublished changes - cannot unpublish items with bids
  if (validatedBody.isPublished === false && item._count.bids > 0) {
    throw new BadRequestError(
      "Cannot unpublish an item that has received bids",
    );
  }

  // Validate end date changes
  if (validatedBody.endDate !== undefined) {
    const newEndDate = validatedBody.endDate
      ? new Date(validatedBody.endDate)
      : null;
    const now = new Date();

    if (
      wouldReopenEndedItem(item.endDate, newEndDate, item.auction.endDate, now)
    ) {
      throw new BadRequestError(
        "Cannot extend end date for an item that has already ended",
      );
    }

    if (
      newEndDate &&
      item.auction.endDate &&
      newEndDate > item.auction.endDate
    ) {
      throw new BadRequestError(
        "Item end date cannot be after the auction end date",
      );
    }

    // Allow ending items early (setting end date to now or past) regardless of itemEndMode
    // Only block setting future custom dates in non-CUSTOM modes
    const isEndingNow = newEndDate && newEndDate <= now;
    if (
      item.auction.itemEndMode !== "CUSTOM" &&
      newEndDate !== null &&
      !isEndingNow
    ) {
      throw new BadRequestError(
        "Custom item end dates are not allowed for this auction",
      );
    }
  }

  const updated = await itemService.updateItem(
    itemId,
    validatedBody,
    item._count.bids > 0,
    ctx.session!.user.id,
  );

  res.status(200).json({
    ...updated,
    endDate: updated.endDate?.toISOString() || null,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });
};

/**
 * DELETE /api/auctions/[id]/items/[itemId] - Delete item
 */
export const deleteItem: ApiHandler = async (_req, res, ctx) => {
  const auctionId = ctx.params.id;
  const itemId = ctx.params.itemId;

  const item = await prisma.auctionItem.findUnique({
    where: { id: itemId },
    include: { _count: { select: { bids: true } } },
  });

  if (!item || item.auctionId !== auctionId) {
    throw new NotFoundError("Item not found");
  }

  if (
    !itemService.canEditItem(
      ctx.session!.user.id,
      item.creatorId,
      ctx.membership!,
      item.isEditableByAdmin,
    )
  ) {
    throw new ForbiddenError("You don't have permission to delete this item");
  }

  if (item._count.bids > 0) {
    throw new BadRequestError("Cannot delete items that have bids");
  }

  await itemService.deleteItem(itemId);
  res.status(200).json({ message: "Item deleted successfully" });
};
