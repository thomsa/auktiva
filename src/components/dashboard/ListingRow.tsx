import { useTranslations } from "next-intl";
import { StatusBadge } from "@/components/common";
import { isItemEnded } from "@/utils/auction-helpers";
import { LedgerRow } from "./BidRow";
import { formatDashboardAmount } from "./dashboard-tally";

interface ListingRowProps {
  item: {
    id: string;
    name: string;
    auctionId: string;
    auctionName: string;
    auctionEndDate: string | null;
    currencySymbol: string;
    startingBid: number;
    currentBid: number | null;
    endDate: string | null;
    thumbnailUrl: string | null;
    bidCount: number;
    isPublished: boolean;
  };
}

export function ListingRow({ item }: ListingRowProps) {
  const t = useTranslations("dashboard.myListings");
  const tItem = useTranslations("item.edit");
  const ended = isItemEnded(item.endDate, item.auctionEndDate);
  const isDraft = !item.isPublished;

  const meta = isDraft ? (
    <StatusBadge variant="draft" size="xs" label={tItem("statusDraft")} />
  ) : (
    <>
      {ended && <StatusBadge status="ended" size="xs" />}
      <span>{t("bids", { count: item.bidCount })}</span>
    </>
  );

  return (
    <LedgerRow
      href={`/auctions/${item.auctionId}/items/${item.id}`}
      name={item.name}
      auctionName={item.auctionName}
      thumbnailUrl={item.thumbnailUrl}
      ended={ended}
      meta={meta}
      amount={formatDashboardAmount(
        item.currentBid || item.startingBid,
        item.currencySymbol,
      )}
    />
  );
}
