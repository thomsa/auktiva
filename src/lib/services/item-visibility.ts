/**
 * Who may see an auction item.
 *
 * Matches the item page and item lists (`getItemDetailPageData`,
 * `getAuctionItemsForListPage`, `getAuctionItemsForSidebar` in
 * item.service.ts): a published item is visible to the auction's members,
 * and a draft only to its creator. Owners and admins get no exception there,
 * so they get none here.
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
