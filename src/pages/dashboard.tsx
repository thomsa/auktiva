import { useMemo } from "react";
import Link from "next/link";
import useSWR from "swr";
import { getMessages, Locale } from "@/i18n";
import { fetcher } from "@/lib/fetcher";
import {
  PageLayout,
  EmptyState,
  SEO,
  HeaderSheet,
  HeaderSheetIcon,
} from "@/components/common";
import { AuctionCard } from "@/components/auction";
import { DashboardTally } from "@/components/dashboard/DashboardTally";
import { BidRow } from "@/components/dashboard/BidRow";
import { ListingRow } from "@/components/dashboard/ListingRow";
import {
  buildDashboardTally,
  type BidStats,
} from "@/components/dashboard/dashboard-tally";
import { SkeletonDashboard } from "@/components/ui/skeleton";
import {
  SortDropdown,
  auctionSortOptions,
  sidebarItemSortOptions,
  sortAuctions,
  sortItems,
} from "@/components/ui/sort-dropdown";
import { useSortFilter, usePollingInterval } from "@/hooks/ui";
import { withAuth } from "@/lib/auth/withAuth";
import { useTranslations } from "next-intl";

interface Auction {
  id: string;
  name: string;
  description: string | null;
  endDate: string | null;
  createdAt: string;
  role: string;
  thumbnailUrl: string | null;
  _count: {
    items: number;
    members: number;
  };
}

interface BidItem {
  id: string;
  name: string;
  thumbnailUrl: string | null;
  currentBid: number | null;
  startingBid: number;
  highestBidderId: string | null;
  endDate: string | null;
  createdAt: string;
  currencySymbol: string;
  auctionId: string;
  auctionName: string;
  auctionEndDate: string | null;
  userHighestBid: number;
}

interface UserItem {
  id: string;
  name: string;
  auctionId: string;
  auctionName: string;
  auctionEndDate: string | null;
  currencySymbol: string;
  startingBid: number;
  currentBid: number | null;
  endDate: string | null;
  createdAt: string;
  thumbnailUrl: string | null;
  bidCount: number;
  isPublished: boolean;
}

interface DashboardData {
  auctions: Auction[];
  bidItems: BidItem[];
  bidStats: BidStats;
  userItems: UserItem[];
}

interface DashboardProps {
  user: {
    id: string;
    name: string | null;
    email: string;
  };
}

const SECTION_HEAD =
  "mb-3.5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between";
const SECTION_TITLE = "text-[22px] font-black leading-tight tracking-[-0.02em]";

export default function DashboardPage({ user }: DashboardProps) {
  const t = useTranslations("dashboard");
  const tEmpty = useTranslations("dashboard.empty");
  const { currentSort: auctionSort } = useSortFilter(
    "auctionSort",
    "date-desc",
  );
  const { currentSort: bidSort } = useSortFilter("bidSort", "date-desc");

  // Use medium priority for dashboard, pauses when tab hidden
  const refreshInterval = usePollingInterval({ priority: "medium" });

  // Client-side data fetching with polling for bid status updates
  const { data, isLoading } = useSWR<DashboardData>(
    "/api/user/dashboard",
    fetcher,
    {
      refreshInterval,
      revalidateOnFocus: true,
    },
  );

  const auctions = useMemo(() => data?.auctions ?? [], [data?.auctions]);
  const bidItems = useMemo(() => data?.bidItems ?? [], [data?.bidItems]);
  const tally = useMemo(
    () => buildDashboardTally({ bidStats: data?.bidStats, bidItems }),
    [data?.bidStats, bidItems],
  );
  const userItems = data?.userItems ?? [];

  const sortedAuctions = useMemo(
    () => sortAuctions(auctions, auctionSort),
    [auctions, auctionSort],
  );

  const sortedBidItems = useMemo(
    () => sortItems(bidItems, bidSort),
    [bidItems, bidSort],
  );

  const header = (
    <HeaderSheet className="mb-8 grid gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <HeaderSheetIcon icon="icon-[tabler--layout-dashboard]" />
          <div className="min-w-0 wrap-anywhere">
            <h1 className="text-2xl font-bold">{t("title")}</h1>
            <p className="text-ink-2">
              {t("welcome", { name: user.name || user.email })}
            </p>
          </div>
        </div>
        <Link
          href="/auctions/create"
          className="btn btn-primary w-full sm:w-auto"
        >
          <span className="icon-[tabler--plus] size-5"></span>
          {t("createAuction")}
        </Link>
      </div>
      {!isLoading && tally.totalBids > 0 && <DashboardTally tally={tally} />}
    </HeaderSheet>
  );

  // Show skeleton while loading
  if (isLoading) {
    return (
      <>
        <SEO title={t("seo.title")} description={t("seo.description")} />
        <PageLayout user={user}>
          {header}
          <SkeletonDashboard />
        </PageLayout>
      </>
    );
  }

  return (
    <>
      <SEO title={t("seo.title")} description={t("seo.description")} />
      <PageLayout user={user}>
        {header}

        {userItems.length > 0 && (
          <section className="mb-9" aria-labelledby="dashboard-listings">
            <div className="mb-3.5">
              <h2 id="dashboard-listings" className={SECTION_TITLE}>
                {t("myListings.title")}
              </h2>
              <p className="mt-0.5 text-sm text-ink-3">
                {t("myListings.subtitle")}
              </p>
            </div>
            <ul className="dash-rows">
              {userItems.map((item) => (
                <ListingRow key={item.id} item={item} />
              ))}
            </ul>
          </section>
        )}

        {bidItems.length > 0 && (
          <section className="mb-9" aria-labelledby="dashboard-bids">
            <div className={SECTION_HEAD}>
              <h2 id="dashboard-bids" className={SECTION_TITLE}>
                {t("activeBids.title")}
              </h2>
              <SortDropdown
                options={sidebarItemSortOptions}
                currentSort={bidSort}
                paramName="bidSort"
              />
            </div>
            <ul className="dash-rows">
              {sortedBidItems.map((item) => (
                <BidRow key={item.id} item={item} userId={user.id} />
              ))}
            </ul>
          </section>
        )}

        {auctions.length === 0 ? (
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body">
              <EmptyState
                icon="icon-[tabler--gavel]"
                title={tEmpty("title")}
                description={tEmpty("description")}
                action={
                  <Link href="/auctions/create" className="btn btn-primary">
                    <span className="icon-[tabler--plus] size-5"></span>
                    {tEmpty("createFirst")}
                  </Link>
                }
              />
            </div>
          </div>
        ) : (
          <section aria-labelledby="dashboard-auctions">
            <div className={SECTION_HEAD}>
              <h2 id="dashboard-auctions" className={SECTION_TITLE}>
                {t("auctions.title")}
              </h2>
              <SortDropdown
                options={auctionSortOptions}
                currentSort={auctionSort}
                paramName="auctionSort"
              />
            </div>
            <ul className="dash-cards">
              {sortedAuctions.map((auction) => (
                <li key={auction.id} className="grid">
                  <AuctionCard auction={auction} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </PageLayout>
    </>
  );
}

export const getServerSideProps = withAuth(async (context) => {
  const messages = await getMessages(context.locale as Locale);

  return {
    props: {
      user: {
        id: context.session.user.id,
        name: context.session.user.name || null,
        email: context.session.user.email || "",
      },
      messages,
    },
  };
});
