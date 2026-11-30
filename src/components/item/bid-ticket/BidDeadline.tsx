import { type ReactNode, useCallback, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useFormatters } from "@/i18n";
import { getCountdownParts } from "@/lib/auction-overview";

export interface BidDeadlineProps {
  endsAt: string | null;
  isEnded: boolean;
  antiSnipeNote: string | null;
}

const TICK_MS = 1000;
const getServerNow = () => null;

function useNowUntil(endsAt: number | null): number | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (endsAt === null || Date.now() > endsAt) return () => {};
      const id = window.setInterval(() => {
        onChange();
        if (Date.now() > endsAt) window.clearInterval(id);
      }, TICK_MS);
      return () => window.clearInterval(id);
    },
    [endsAt],
  );
  const readSecond = useCallback(
    () => Math.floor(Date.now() / TICK_MS) * TICK_MS,
    [],
  );
  return useSyncExternalStore(subscribe, readSecond, getServerNow);
}

function useCountdownText(endsAt: string | null): string | null {
  const t = useTranslations("auction.overview");
  const end = endsAt === null ? null : new Date(endsAt).getTime();
  const now = useNowUntil(end);
  if (end === null || now === null || now >= end) return null;
  const parts = getCountdownParts(end - now);
  const time = t(`countdown.${parts.format}`, {
    days: parts.days,
    hours: parts.hours,
    minutes: parts.minutes,
    seconds: String(parts.seconds).padStart(
      parts.format === "minutes" ? 2 : 1,
      "0",
    ),
  });
  return t("timeLeft", { time });
}

function DeadlineLine({
  icon,
  className,
  children,
}: {
  icon: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <p className={`flex items-center gap-2 ${className}`}>
      <span className={`${icon} size-4 shrink-0`} aria-hidden="true"></span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}

function EndedDeadline({ endsAt }: { endsAt: string | null }) {
  const t = useTranslations("item.bid");
  const { formatDate } = useFormatters();
  return (
    <DeadlineLine
      icon="icon-[tabler--flag]"
      className="font-semibold text-closed"
    >
      {endsAt
        ? t("endedAtLine", { date: formatDate(endsAt) })
        : t("biddingEnded")}
    </DeadlineLine>
  );
}

function OpenDeadline({ endsAt }: { endsAt: string }) {
  const t = useTranslations("item.bid");
  const { formatDate } = useFormatters();
  const countdown = useCountdownText(endsAt);
  return (
    <>
      {countdown && (
        <DeadlineLine
          icon="icon-[tabler--clock]"
          className="font-bold text-marker tabular-nums"
        >
          <time dateTime={endsAt}>{countdown}</time>
        </DeadlineLine>
      )}
      <p className={`bid-deadline-date ${countdown ? "" : "is-only"}`}>
        {t("endsAtLine", { date: formatDate(endsAt) })}
      </p>
    </>
  );
}

export function BidDeadline({
  endsAt,
  isEnded,
  antiSnipeNote,
}: BidDeadlineProps) {
  const t = useTranslations("item.bid");
  return (
    <div className="bid-deadline">
      {isEnded ? (
        <EndedDeadline endsAt={endsAt} />
      ) : endsAt ? (
        <OpenDeadline endsAt={endsAt} />
      ) : (
        <DeadlineLine icon="icon-[tabler--infinity]" className="text-ink-3">
          {t("noEndDate")}
        </DeadlineLine>
      )}
      {antiSnipeNote && !isEnded && (
        <DeadlineLine
          icon="icon-[tabler--shield]"
          className="bid-deadline-note text-[0.8125rem] text-warning"
        >
          {antiSnipeNote}
        </DeadlineLine>
      )}
    </div>
  );
}
