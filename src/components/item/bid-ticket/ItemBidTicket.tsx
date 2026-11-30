import { type ReactNode, useState } from "react";
import type { Channel } from "pusher-js";
import { useTranslations } from "next-intl";
import { Ticket, TicketShadow } from "@/components/paper";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LiveBidsIndicator } from "@/components/auction/LiveBidsIndicator";
import { useFormatters } from "@/i18n";
import { BidStub, type BidStubProps } from "./BidStub";
import { BidDeadline, type BidDeadlineProps } from "./BidDeadline";
import { TornStub } from "./TornStub";
import type { TearOff } from "./useTearOff";

export interface BidSummaryProps {
  titleId: string;
  currentAmount: string;
  startingAmount: string;
  isLeading: boolean;
  isLive: boolean;
  deadline: BidDeadlineProps;
  channel: Channel | null;
}

export interface BidDetailsProps {
  currencyName: string;
  minimumStep: string;
  totalBids: number;
}

export interface ItemBidTicketProps {
  summary: BidSummaryProps;
  details: BidDetailsProps;
  stub: BidStubProps;
  tearOff: TearOff;
}

export type ItemBidPanelState = "owner" | "ended" | "closed";

export interface ItemBidPanelProps {
  summary: BidSummaryProps;
  details: BidDetailsProps;
  state: ItemBidPanelState;
  winnerEmail: string | null;
  onEndBidding: (() => void) | null;
}

function BidSummary({
  titleId,
  currentAmount,
  startingAmount,
  isLeading,
  isLive,
  deadline,
  channel,
}: BidSummaryProps) {
  const t = useTranslations("item.bid");
  return (
    <>
      <h2 id={titleId} className="bid-panel-title">
        <span
          className="icon-[tabler--gavel] size-5 text-ink-3"
          aria-hidden="true"
        ></span>
        {t("title")}
      </h2>
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-3">
          <span className="bid-panel-label">{t("currentBid")}</span>
          {isLive && <StatusBadge status="active" />}
        </div>
        <p className="bid-panel-amount">{currentAmount}</p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-[0.8125rem] text-ink-3 tabular-nums">
            {t("startingBidLine", { amount: startingAmount })}
          </p>
          <LiveBidsIndicator channel={channel} />
        </div>
      </div>
      {isLeading && (
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-semibold text-success">
          <StatusBadge status="winning" />
          <span>{t("highestBidder")}</span>
        </p>
      )}
      <BidDeadline {...deadline} />
    </>
  );
}

function BidDetails({
  currencyName,
  minimumStep,
  totalBids,
  className = "",
}: BidDetailsProps & { className?: string }) {
  const t = useTranslations("item.bid");
  const { formatNumber } = useFormatters();
  const rows: Array<{ icon: string; term: string; value: ReactNode }> = [
    { icon: "icon-[tabler--coins]", term: t("currency"), value: currencyName },
    {
      icon: "icon-[tabler--stairs-up]",
      term: t("minimumStep"),
      value: minimumStep,
    },
    {
      icon: "icon-[tabler--gavel]",
      term: t("totalBids"),
      value: formatNumber(totalBids),
    },
  ];
  return (
    <dl className={`bid-details ${className}`}>
      {rows.map((row) => (
        <div key={row.term}>
          <dt>
            <span className={`${row.icon} size-4`} aria-hidden="true"></span>
            {row.term}
          </dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function useFrozenWhile<T>(value: T, key: number | null): T {
  const [frozen, setFrozen] = useState({ key, value });
  if (frozen.key !== key) {
    setFrozen({ key, value });
    return value;
  }
  return frozen.value;
}

export function ItemBidTicket({
  summary,
  details,
  stub,
  tearOff: { bindShell, bindStub, bindField, bindPiece, torn },
}: ItemBidTicketProps) {
  const tornStub = useFrozenWhile(stub, torn?.key ?? null);

  return (
    <div className="item-bid-ticket">
      <div ref={bindShell}>
        <TicketShadow>
          <Ticket
            as="section"
            cut="card"
            tearFromBottom="measure"
            aria-labelledby={summary.titleId}
            className="bid-ticket"
          >
            <BidSummary {...summary} />
            <BidDetails {...details} className="bid-details--inside" />
            <Ticket.Tear />
            <BidStub {...stub} stubRef={bindStub} fieldRef={bindField} />
          </Ticket>
        </TicketShadow>
      </div>
      <BidDetails {...details} className="bid-details--below" />
      {torn && <TornStub piece={torn} stub={tornStub} pieceRef={bindPiece} />}
    </div>
  );
}

function PanelMessage({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) {
  return (
    <p className="flex items-start gap-2.5 rounded-box bg-base-200 px-4 py-3 text-sm font-medium text-ink-2">
      <span
        className={`${icon} mt-0.5 size-5 shrink-0`}
        aria-hidden="true"
      ></span>
      <span>{children}</span>
    </p>
  );
}

function WinnerContact({ email }: { email: string }) {
  const t = useTranslations("item.bid");
  return (
    <div className="grid gap-0.5 text-sm">
      <span className="font-bold">{t("winnerContact")}</span>
      <a
        href={`mailto:${email}`}
        className="link link-hover break-all text-pen"
      >
        {email}
      </a>
    </div>
  );
}

function PanelState({
  state,
  winnerEmail,
  onEndBidding,
}: Omit<ItemBidPanelProps, "summary" | "details">) {
  const t = useTranslations("item");
  if (state === "ended") {
    return (
      <>
        <PanelMessage icon="icon-[tabler--hammer-off]">
          {t("bid.biddingEnded")}
        </PanelMessage>
        {winnerEmail && <WinnerContact email={winnerEmail} />}
      </>
    );
  }
  if (state === "owner") {
    return (
      <>
        <PanelMessage icon="icon-[tabler--info-circle]">
          {t("bid.cannotBidOwn")}
        </PanelMessage>
        {onEndBidding && (
          <button
            type="button"
            onClick={onEndBidding}
            className="btn btn-error btn-block gap-2"
          >
            <span
              className="icon-[tabler--player-stop] size-5"
              aria-hidden="true"
            ></span>
            {t("edit.endButton")}
          </button>
        )}
      </>
    );
  }
  return (
    <PanelMessage icon="icon-[tabler--lock]">{t("bid.cannotBid")}</PanelMessage>
  );
}

export function ItemBidPanel({
  summary,
  details,
  ...state
}: ItemBidPanelProps) {
  return (
    <section
      aria-labelledby={summary.titleId}
      className="bid-panel-sheet rounded-box border border-hair bg-base-100 shadow-lift"
    >
      <BidSummary {...summary} />
      <PanelState {...state} />
      <BidDetails {...details} />
    </section>
  );
}
