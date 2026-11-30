import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  LadderHeader,
  LadderRow,
  LotMarker,
  Ticket,
  TicketShadow,
  useLadderWrite,
  type LadderWrite,
} from "@/components/paper";
import { usePrefersReducedMotion } from "@/components/seasonal";
import { LADDER_LENGTH, type LadderBid } from "@/lib/ladder-bid";
import { LANDING_PHOTOS } from "./landing-photos";

const SAMPLE_BID_INTERVAL_MS = 3200;
const SAMPLE_BIDDERS: readonly (string | null)[] = [
  "Anna R.",
  null,
  "Jonas W.",
  "Márta K.",
  "Peter H.",
];
const FIRST_SAMPLE_AMOUNT = 150;
const SAMPLE_AMOUNT_STEP = 15;
const EARLIER_SAMPLE_BIDS = 8;
const INITIAL_NEWEST_INDEX = LADDER_LENGTH - 1;
const SAMPLE_LOT_NUMBER = 12;
const SAMPLE_CURRENCY = "EUR";
const CLOSES_IN_DAYS = 2;

function sampleBid(index: number): LadderBid {
  const bidderName = SAMPLE_BIDDERS[index % SAMPLE_BIDDERS.length];
  return {
    id: `sample-${index}`,
    amount: FIRST_SAMPLE_AMOUNT + index * SAMPLE_AMOUNT_STEP,
    enteredRepresentation: null,
    currencyProfileId: null,
    createdAt: "",
    bidderName,
    isAnonymous: bidderName === null,
    isMine: false,
  };
}

function sampleLadder(newestIndex: number): LadderBid[] {
  return Array.from({ length: LADDER_LENGTH }, (_, offset) =>
    sampleBid(newestIndex - offset),
  );
}

function subscribeVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

function usePageVisible() {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === "visible",
    () => false,
  );
}

function useOnScreen(element: HTMLElement | null) {
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    if (!element) {
      return;
    }
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry.isIntersecting),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return onScreen;
}

function useSampleBidIndex(running: boolean) {
  const [newestIndex, setNewestIndex] = useState(INITIAL_NEWEST_INDEX);

  useEffect(() => {
    if (!running) {
      return;
    }
    const timer = window.setInterval(
      () => setNewestIndex((index) => index + 1),
      SAMPLE_BID_INTERVAL_MS,
    );
    return () => window.clearInterval(timer);
  }, [running]);

  return newestIndex;
}

function rowMotion(bid: LadderBid, written: LadderWrite) {
  if (bid.id === written.strikingId) return "striking";
  if (bid.id === written.writingId) return "writing";
  return null;
}

function SampleLadder({ written }: { written: LadderWrite }) {
  const t = useTranslations("common.ladder");
  const locale = useLocale();
  const euro = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: SAMPLE_CURRENCY,
    maximumFractionDigits: 0,
  });
  const current = written.lines[0];
  const oldestFirst = [...written.lines].reverse();

  return (
    <div className="ladder" role="table">
      <LadderHeader currencyCode={SAMPLE_CURRENCY} />
      {oldestFirst.map((bid) => {
        const motion = rowMotion(bid, written);
        const isCurrent = bid === current && motion !== "striking";
        return (
          <LadderRow
            key={bid.id}
            kind={isCurrent ? "current" : "old"}
            who={bid.bidderName ?? t("anonymous")}
            amount={euro.format(bid.amount)}
            motion={motion}
          />
        );
      })}
    </div>
  );
}

function PauseToggle({
  paused,
  onToggle,
}: {
  paused: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations("landing.hero.example");

  return (
    <button
      type="button"
      className="btn btn-circle size-11 border-ink-4 text-ink-2"
      aria-pressed={paused}
      aria-label={t("pause")}
      title={paused ? t("play") : t("pause")}
      onClick={onToggle}
    >
      <span
        className={`${paused ? "icon-[tabler--player-play]" : "icon-[tabler--player-pause]"} size-5`}
        aria-hidden="true"
      />
    </button>
  );
}

export function HeroExampleTicket() {
  const t = useTranslations("landing.hero.example");
  const locale = useLocale();
  const reducedMotion = usePrefersReducedMotion();
  const pageVisible = usePageVisible();
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const onScreen = useOnScreen(frame);
  const [paused, setPaused] = useState(false);
  const newestIndex = useSampleBidIndex(
    !reducedMotion && !paused && onScreen && pageVisible,
  );
  const written = useLadderWrite(sampleLadder(newestIndex));
  const bidCount = newestIndex + 1 + EARLIER_SAMPLE_BIDS;
  const closesIn = new Intl.RelativeTimeFormat(locale, {
    numeric: "auto",
  }).format(CLOSES_IN_DAYS, "day");
  const photo = LANDING_PHOTOS.quilt;

  return (
    <div ref={setFrame} className="landing-hero-example">
      <TicketShadow>
        <Ticket
          as="article"
          cut="card"
          tearFromBottom="measure"
          className="hero-ticket"
          aria-label={t("ariaLabel")}
        >
          <div className="hero-ticket-top">
            <LotMarker size="lg" number={SAMPLE_LOT_NUMBER} index={0} />
            <div className="min-w-0">
              <p className="hero-ticket-title">{t("itemName")}</p>
              <p className="hero-ticket-auction">{t("auctionLabel")}</p>
            </div>
          </div>
          <div className="hero-ticket-photo">
            <Image
              src={photo.src}
              width={photo.width}
              height={photo.height}
              alt={t("photoAlt")}
              sizes="(min-width: 1024px) 460px, (min-width: 520px) 460px, 100vw"
              priority
            />
          </div>
          <Ticket.Tear />
          <SampleLadder written={written} />
          <div className="hero-ticket-foot">
            <span>{t("bidCount", { count: bidCount })}</span>
            <span className="hero-ticket-closing">
              <span
                className="icon-[tabler--clock] size-4"
                aria-hidden="true"
              />
              {t("closes", { time: closesIn })}
            </span>
            {!reducedMotion && (
              <PauseToggle
                paused={paused}
                onToggle={() => setPaused((value) => !value)}
              />
            )}
          </div>
        </Ticket>
      </TicketShadow>
    </div>
  );
}
