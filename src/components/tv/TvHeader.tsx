import {
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
  type Ref,
} from "react";
import type { Channel } from "pusher-js";
import { useTranslations } from "next-intl";
import { LiveBidsIndicator } from "@/components/auction";
import { formatAuctionBidDisplay } from "@/lib/currency-display";
import { formatLotNumber } from "@/lib/lot-number";
import { TotalBidsSoFar, type ResolveCurrencyByCode } from "./TotalBidsSoFar";
import { formatTvCountdown, tvCountdownTickMs } from "./tv-countdown";
import { findLatestTvBid } from "./tv-order";
import { topBidTotals, tvBidCounts, type TopBidTotal } from "./tv-totals";
import type { ResolveCurrencyProfile, TvItem } from "./tv-types";

interface TvHeaderProps {
  ref?: Ref<HTMLElement>;
  auctionName: string;
  endDate: string | null;
  items: readonly TvItem[] | null;
  channel: Channel | null;
  resolveCurrency: ResolveCurrencyByCode;
  resolveCurrencyProfile?: ResolveCurrencyProfile;
}

function createClock() {
  let now = Date.now();
  return {
    read: () => now,
    sync: () => {
      now = Date.now();
    },
  };
}

function nullOnServer() {
  return null;
}

function useCountdownNow(endTime: number | null): number | null {
  const [clock] = useState(createClock);
  const subscribe = useCallback(
    (onChange: () => void) => {
      clock.sync();
      if (endTime === null) return () => {};
      let timer: number | undefined;
      const tick = () => {
        clock.sync();
        onChange();
        const msLeft = endTime - clock.read();
        if (msLeft > 0)
          timer = window.setTimeout(tick, tvCountdownTickMs(msLeft));
      };
      const msLeft = endTime - clock.read();
      if (msLeft > 0)
        timer = window.setTimeout(tick, tvCountdownTickMs(msLeft));
      return () => window.clearTimeout(timer);
    },
    [clock, endTime],
  );
  return useSyncExternalStore(subscribe, clock.read, nullOnServer);
}

function parseEndTime(endDate: string | null): number | null {
  if (endDate === null) return null;
  const time = Date.parse(endDate);
  return Number.isNaN(time) ? null : time;
}

function Countdown({ endDate }: { endDate: string | null }) {
  const t = useTranslations("auction.tv");
  const endTime = parseEndTime(endDate);
  const now = useCountdownNow(endTime);

  if (endTime === null || now === null) return null;

  const msLeft = endTime - now;
  if (msLeft <= 0) {
    return <span className="tv-closing is-closed">{t("closed")}</span>;
  }

  const { format, ...values } = formatTvCountdown(msLeft);
  return (
    <span className="tv-closing">
      <span
        className="icon-[tabler--clock] tv-bar-icon"
        aria-hidden="true"
      ></span>
      <span>
        {t.rich("closesIn", {
          time: t(`countdown.${format}`, values),
          b: (chunks) => (
            <time dateTime={endDate ?? undefined} className="tv-closing-time">
              {chunks}
            </time>
          ),
        })}
      </span>
    </span>
  );
}

function LatestBid({
  items,
  resolveCurrencyProfile,
}: {
  items: readonly TvItem[];
  resolveCurrencyProfile?: ResolveCurrencyProfile;
}) {
  const t = useTranslations("auction.tv");
  const tLadder = useTranslations("common.ladder");
  const latest = findLatestTvBid(items);

  let text = "";
  if (latest) {
    const { item, bid } = latest;
    const name =
      bid.isAnonymous || bid.bidderName === null
        ? tLadder("anonymous")
        : bid.bidderName;
    const amount = formatAuctionBidDisplay({
      amount: bid.amount,
      enteredRepresentation: bid.enteredRepresentation,
      profile: bid.currencyProfileId
        ? (resolveCurrencyProfile?.(bid.currencyProfileId) ?? null)
        : null,
      fallbackSymbol: item.currency.symbol,
    });
    text =
      item.lotNumber === null
        ? t("latestItem", { name, amount, item: item.name })
        : t("latest", { name, amount, lot: formatLotNumber(item.lotNumber) });
  }

  return (
    <p className="tv-latest" aria-live="polite">
      {latest && (
        <span
          className="icon-[tabler--gavel] tv-bar-icon"
          aria-hidden="true"
        ></span>
      )}
      <span className="tv-latest-text">{text}</span>
    </p>
  );
}

function totalsOrZero(items: readonly TvItem[]): TopBidTotal[] {
  const totals = topBidTotals(items);
  if (totals.length > 0) return totals;
  const first = items.find((item) => item.isPublished);
  return first
    ? [
        {
          currencyCode: first.currencyCode,
          currencySymbol: first.currency.symbol,
          total: 0,
        },
      ]
    : [];
}

export function TvHeader({
  ref,
  auctionName,
  endDate,
  items,
  channel,
  resolveCurrency,
  resolveCurrencyProfile,
}: TvHeaderProps) {
  const t = useTranslations("auction.tv");
  const totals = useMemo(() => (items ? totalsOrZero(items) : []), [items]);
  const counts = useMemo(() => (items ? tvBidCounts(items) : null), [items]);

  return (
    <header ref={ref} className="tv-head">
      <div className="tv-id">
        <span className="tv-mark" aria-hidden="true">
          <span className="icon-[tabler--gavel]"></span>
        </span>
        <div className="tv-id-text">
          <h1 className="tv-name">{auctionName}</h1>
          <LiveBidsIndicator channel={channel} className="tv-live" />
        </div>
      </div>
      <TotalBidsSoFar totals={totals} resolveCurrency={resolveCurrency} />
      <div className="tv-bar">
        {counts && (
          <>
            <span>{t("bids", { count: counts.bids })}</span>
            <span>
              {t("lotsWithBids", {
                withBids: counts.lotsWithBids,
                total: counts.lots,
              })}
            </span>
          </>
        )}
        <Countdown endDate={endDate} />
        <LatestBid
          items={items ?? []}
          resolveCurrencyProfile={resolveCurrencyProfile}
        />
      </div>
    </header>
  );
}
