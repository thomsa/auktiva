/**
 * Who may see an auction item.
 *
 * The rule for the item page, the item lists, the item API and the item's
 * realtime channel: a published item is visible to the auction's members, and
 * a draft only to its creator. Owners and admins get no exception.
 */

export interface ItemVisibilityFields {
  isPublished: boolean;
  creatorId: string;
}

/** True when the item is published or the viewer created it. */
export function isItemVisibleTo(
  item: ItemVisibilityFields,
  viewerId: string,
): boolean {
  return item.isPublished || item.creatorId === viewerId;
}

/** Prisma `where` fragment for the items a viewer may see. */
export function visibleItemsWhere(viewerId: string) {
  return { OR: [{ isPublished: true }, { creatorId: viewerId }] };
}
