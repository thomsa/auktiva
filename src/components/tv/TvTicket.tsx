import { useMemo, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useFormatters } from "@/i18n";
import { BidLadder, LotMarker, Ticket, TicketShadow } from "@/components/paper";
import { toTvLadderProps } from "./tv-ladder-lines";
import type { ResolveCurrencyProfile, TvItem } from "./tv-types";

const RELATIVE_TIME_REFRESH_MS = 15_000;

interface TvTicketProps {
  item: TvItem;
  titleId: string;
  isNewBid: boolean;
  resolveCurrencyProfile?: ResolveCurrencyProfile;
}

function subscribeToRelativeTimeTicks(onTick: () => void) {
  const timer = window.setInterval(onTick, RELATIVE_TIME_REFRESH_MS);
  return () => window.clearInterval(timer);
}

function currentRelativeTimeTick() {
  return Math.floor(Date.now() / RELATIVE_TIME_REFRESH_MS);
}

function serverRelativeTimeTick() {
  return null;
}

function useRelativeTimeTick() {
  return useSyncExternalStore(
    subscribeToRelativeTimeTicks,
    currentRelativeTimeTick,
    serverRelativeTimeTick,
  );
}

function notAfterNow(isoDate: string) {
  return new Date(Math.min(Date.parse(isoDate), Date.now()));
}

function TicketPhoto({ item, isNewBid }: { item: TvItem; isNewBid: boolean }) {
  const t = useTranslations("auction.tv");

  return (
    <figure className="tv-ticket-photo">
      {item.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.thumbnailUrl} alt={item.name} decoding="async" />
      ) : (
        <span
          className="icon-[tabler--photo] tv-ticket-photo-empty"
          aria-hidden="true"
        ></span>
      )}
      {isNewBid && <span className="tv-stamp">{t("newBid")}</span>}
    </figure>
  );
}

function TicketFooter({
  bidCount,
  lastBidAt,
}: {
  bidCount: number;
  lastBidAt: string | null;
}) {
  const t = useTranslations("auction.tv");
  const { formatRelativeTime } = useFormatters();
  const tick = useRelativeTimeTick();

  return (
    <div className="tv-ticket-foot">
      {bidCount > 0 && <span>{t("ticketBids", { count: bidCount })}</span>}
      {lastBidAt && tick !== null && (
        <time dateTime={lastBidAt}>
          {formatRelativeTime(notAfterNow(lastBidAt))}
        </time>
      )}
    </div>
  );
}

export function TvTicket({
  item,
  titleId,
  isNewBid,
  resolveCurrencyProfile,
}: TvTicketProps) {
  const ladder = useMemo(() => toTvLadderProps(item), [item]);
  const glowKey = isNewBid ? (item.lastBids[0]?.id ?? item.lastBidAt) : null;

  return (
    <TicketShadow deferPaint className="tv-ticket-shadow">
      <Ticket
        cut="card"
        tearFromBottom="measure"
        glowKey={glowKey}
        className="tv-ticket"
      >
        <div className="tv-ticket-top">
          <LotMarker number={item.lotNumber} index={item.lotNumber ?? 0} />
          <h2 id={titleId} className="tv-ticket-title">
            {item.name}
          </h2>
        </div>
        <TicketPhoto item={item} isNewBid={isNewBid} />
        <Ticket.Tear />
        <BidLadder
          {...ladder}
          resolveCurrencyProfile={resolveCurrencyProfile}
          className="tv-ladder"
        />
        <TicketFooter bidCount={item._count.bids} lastBidAt={item.lastBidAt} />
      </Ticket>
    </TicketShadow>
  );
}
