import type { ReactNode } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/common";
import { getBidStatus, isItemEnded } from "@/utils/auction-helpers";
import { formatDashboardAmount } from "./dashboard-tally";

interface LedgerRowProps {
  href: string;
  name: string;
  auctionName: string;
  thumbnailUrl: string | null;
  ended: boolean;
  meta: ReactNode;
  amount: string;
}

export function LedgerRow({
  href,
  name,
  auctionName,
  thumbnailUrl,
  ended,
  meta,
  amount,
}: LedgerRowProps) {
  return (
    <li>
      <Link
        href={href}
        className={`dash-row ${ended ? "dash-row--ended" : ""}`}
      >
        <span className="dash-row-thumb">
          {thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumbnailUrl} alt="" width={56} height={56} />
          ) : (
            <span
              aria-hidden="true"
              className="icon-[tabler--photo] size-[22px]"
            ></span>
          )}
        </span>
        <span className="min-w-0">
          <span className="dash-row-name block">{name}</span>
          <span className="dash-row-auction block">{auctionName}</span>
          <span className="dash-row-meta">{meta}</span>
        </span>
        <span className="dash-row-amount">{amount}</span>
      </Link>
    </li>
  );
}

interface BidRowProps {
  item: {
    id: string;
    name: string;
    thumbnailUrl: string | null;
    currentBid: number | null;
    highestBidderId: string | null;
    endDate: string | null;
    currencySymbol: string;
    auctionId: string;
    auctionName: string;
    auctionEndDate: string | null;
  };
  userId: string;
}

export function BidRow({ item, userId }: BidRowProps) {
  const ended = isItemEnded(item.endDate, item.auctionEndDate);
  const status = getBidStatus(item.highestBidderId === userId, ended);

  return (
    <LedgerRow
      href={`/auctions/${item.auctionId}/items/${item.id}`}
      name={item.name}
      auctionName={item.auctionName}
      thumbnailUrl={item.thumbnailUrl}
      ended={ended}
      meta={<StatusBadge status={status} size="xs" />}
      amount={formatDashboardAmount(item.currentBid ?? 0, item.currencySymbol)}
    />
  );
}
