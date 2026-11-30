import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { isItemEnded } from "@/utils/auction-helpers";

export const YOUR_BIDS_ANNOUNCE_INTERVAL_MS = 2000;

interface TalliedItem {
  endDate: string | null;
  userHasBid: boolean;
  highestBidderId: string | null;
}

interface YourBidsTallyProps {
  items: readonly TalliedItem[];
  userId: string;
  auctionEndDate: string | null;
  className?: string;
}

interface YourBidsCounts {
  winning: number;
  outbid: number;
}

export function countYourBids(
  items: readonly TalliedItem[],
  userId: string,
  auctionEndDate: string | null,
  now: Date = new Date(),
): YourBidsCounts {
  let winning = 0;
  let outbid = 0;
  for (const item of items) {
    if (!item.userHasBid || isItemEnded(item.endDate, auctionEndDate, now)) {
      continue;
    }
    if (item.highestBidderId === userId) winning += 1;
    else outbid += 1;
  }
  return { winning, outbid };
}

function useThrottledAnnouncement(message: string, intervalMs: number) {
  const [announced, setAnnounced] = useState("");
  const lastSpokenAt = useRef(0);
  const firstMessage = useRef(message);

  useEffect(() => {
    if (message === firstMessage.current) return;
    firstMessage.current = "";
    const wait = Math.max(0, lastSpokenAt.current + intervalMs - Date.now());
    const timer = window.setTimeout(() => {
      lastSpokenAt.current = Date.now();
      setAnnounced(message);
    }, wait);
    return () => window.clearTimeout(timer);
  }, [message, intervalMs]);

  return announced;
}

export function YourBidsTally({
  items,
  userId,
  auctionEndDate,
  className = "",
}: YourBidsTallyProps) {
  const t = useTranslations("auction.yourBids");
  const { winning, outbid } = useMemo(
    () => countYourBids(items, userId, auctionEndDate),
    [items, userId, auctionEndDate],
  );
  const hasBids = winning + outbid > 0;
  const winningText = t("winning", { count: winning });
  const outbidText = t("outbid", { count: outbid });
  const summary = hasBids ? `${t("label")} ${winningText} · ${outbidText}` : "";
  const announcement = useThrottledAnnouncement(
    summary,
    YOUR_BIDS_ANNOUNCE_INTERVAL_MS,
  );

  return (
    <>
      {hasBids && (
        <p
          className={`text-sm font-semibold leading-5 text-ink-2 ${className}`}
        >
          {t("label")} <b className="font-bold text-success">{winningText}</b>
          {" · "}
          <b className="font-bold text-warning">{outbidText}</b>
        </p>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </>
  );
}
