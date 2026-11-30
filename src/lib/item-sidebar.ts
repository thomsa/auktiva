interface SidebarLiveFields {
  id: string;
  currentBid: number | null;
  highestBidderId: string | null;
  endDate: string | null;
  userHasBid: boolean;
}

type ViewedItemState = Pick<
  SidebarLiveFields,
  "id" | "currentBid" | "highestBidderId" | "endDate"
>;

export function withViewedItemState<T extends SidebarLiveFields>(
  sidebarItems: readonly T[],
  viewedItem: ViewedItemState,
  viewerId: string,
): T[] {
  return sidebarItems.map((sidebarItem) =>
    sidebarItem.id === viewedItem.id
      ? {
          ...sidebarItem,
          currentBid: viewedItem.currentBid,
          highestBidderId: viewedItem.highestBidderId,
          endDate: viewedItem.endDate,
          userHasBid:
            sidebarItem.userHasBid || viewedItem.highestBidderId === viewerId,
        }
      : sidebarItem,
  );
}
