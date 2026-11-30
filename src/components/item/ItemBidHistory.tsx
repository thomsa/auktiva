import { useId, useMemo } from "react";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LadderHeader, LadderRow, useLadderWrite } from "@/components/paper";
import { joinClasses } from "@/components/paper/join-classes";
import { useFormatters } from "@/i18n";
import { formatAuctionBidDisplay } from "@/lib/currency-display";
import type { LadderBid } from "@/lib/ladder-bid";
import {
  bidderInitial,
  collectCurrencyProfiles,
  toHistoryLines,
  type ItemHistoryBid,
} from "./bid-history-lines";

export type { ItemHistoryBid } from "./bid-history-lines";

interface ItemBidHistoryProps {
  bids: readonly ItemHistoryBid[];
  viewerId: string;
  currencyCode: string;
  fallbackSymbol: string;
  className?: string;
}

type LineMotion = "striking" | "writing" | null;

function lineMotion(
  lineId: string,
  strikingId: string | null,
  writingId: string | null,
): LineMotion {
  if (lineId === strikingId) return "striking";
  if (lineId === writingId) return "writing";
  return null;
}

function BidderAvatar({ name }: { name: string | null }) {
  const initial = bidderInitial(name);

  return (
    <span
      aria-hidden="true"
      className={joinClasses("item-history-avatar", !initial && "is-anonymous")}
    >
      {initial ?? "?"}
    </span>
  );
}

export function ItemBidHistory({
  bids,
  viewerId,
  currencyCode,
  fallbackSymbol,
  className,
}: ItemBidHistoryProps) {
  const t = useTranslations("item.history");
  const { formatDate, formatNumber } = useFormatters();
  const headingId = useId();
  const lines = useMemo(() => toHistoryLines(bids, viewerId), [bids, viewerId]);
  const profiles = useMemo(() => collectCurrencyProfiles(bids), [bids]);
  const written = useLadderWrite(lines);
  const current = written.lines[0];

  const bidderLabel = (line: LadderBid) => {
    if (line.isMine) return t("you");
    return line.bidderName ?? t("anonymous");
  };

  const formatAmount = (line: LadderBid) =>
    formatAuctionBidDisplay({
      amount: line.amount,
      enteredRepresentation: line.enteredRepresentation,
      profile: line.currencyProfileId
        ? (profiles.get(line.currencyProfileId) ?? null)
        : null,
      fallbackSymbol,
    });

  return (
    <section
      className={joinClasses("item-history", className)}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="item-history-title">
        <span
          aria-hidden="true"
          className="icon-[tabler--list-numbers] size-4"
        ></span>
        {t("title")}
        <span className="item-history-count">{formatNumber(bids.length)}</span>
      </h2>
      <div
        className="ladder ladder--full"
        role="table"
        aria-labelledby={headingId}
      >
        <LadderHeader currencyCode={currencyCode} />
        {written.lines.length === 0 && (
          <LadderRow kind="first" who={t("noBids")} />
        )}
        {written.lines.map((line) => {
          const motion = lineMotion(
            line.id,
            written.strikingId,
            written.writingId,
          );
          const isCurrent = line === current && motion !== "striking";
          return (
            <LadderRow
              key={line.id}
              kind={isCurrent ? "current" : "old"}
              standing={isCurrent && line.isMine ? "leading" : null}
              motion={motion}
              who={
                <>
                  <BidderAvatar name={line.bidderName} />
                  <span className="item-history-name">
                    <span className="item-history-label">
                      {bidderLabel(line)}
                    </span>
                    {isCurrent && (
                      <StatusBadge
                        status="winning"
                        size="xs"
                        label={t("highest")}
                      />
                    )}
                  </span>
                  <time className="item-history-when" dateTime={line.createdAt}>
                    {formatDate(line.createdAt)}
                  </time>
                </>
              }
              amount={formatAmount(line)}
            />
          );
        })}
      </div>
    </section>
  );
}
