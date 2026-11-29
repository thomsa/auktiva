import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  type CurrencyDisplayProfile,
  formatAuctionBidDisplay,
} from "@/lib/currency-display";
import { LADDER_LENGTH, type LadderBid } from "@/lib/ladder-bid";
import { joinClasses } from "./join-classes";
import { useLadderWrite } from "./useLadderWrite";

export type LadderStanding = "leading" | "outbid" | null;

type LadderRowKind = "old" | "current" | "empty" | "blank" | "first";

type LadderRowMotion = "striking" | "writing" | null;

interface LadderRowProps {
  kind: LadderRowKind;
  who: ReactNode;
  amount?: ReactNode;
  standing?: LadderStanding;
  motion?: LadderRowMotion;
  className?: string;
}

interface LadderHeaderProps {
  currencyCode: string;
  className?: string;
}

interface BidLadderProps {
  lines: readonly LadderBid[];
  startingBid: number;
  currencySymbol: string;
  currencyCode: string;
  resolveCurrencyProfile?: (
    currencyProfileId: string,
  ) => CurrencyDisplayProfile | null | undefined;
  standing?: LadderStanding;
  className?: string;
}

type PaddingKind = "empty" | "blank" | "first";

const PADDING_ORDER: readonly PaddingKind[] = ["empty", "blank", "first"];

const STANDING_CLASS: Record<"leading" | "outbid", string> = {
  leading: "is-win",
  outbid: "is-outbid",
};

const ROW_KIND_CLASS: Record<LadderRowKind, string> = {
  old: "ladder-row--old",
  current: "ladder-row--current",
  empty: "ladder-row--empty",
  blank: "ladder-row--empty",
  first: "ladder-row--first",
};

const MOTION_CLASS: Record<"striking" | "writing", string> = {
  striking: "is-striking",
  writing: "is-writing",
};

export function LadderHeader({ currencyCode, className }: LadderHeaderProps) {
  const t = useTranslations("common.ladder");

  return (
    <div className={joinClasses("ladder-head", className)} role="row">
      <span role="columnheader">{t("bidder")}</span>
      <span role="columnheader">{t("bidIn", { currency: currencyCode })}</span>
    </div>
  );
}

export function LadderRow({
  kind,
  who,
  amount,
  standing = null,
  motion = null,
  className,
}: LadderRowProps) {
  const isBlank = kind === "blank";
  const spansRow = amount === undefined && !isBlank;

  return (
    <div
      className={joinClasses(
        "ladder-row",
        ROW_KIND_CLASS[kind],
        kind === "current" && standing && STANDING_CLASS[standing],
        motion && MOTION_CLASS[motion],
        className,
      )}
      role={isBlank ? undefined : "row"}
      aria-hidden={isBlank ? true : undefined}
    >
      <span
        className={joinClasses("ladder-who", spansRow && "ladder-who--span")}
        role={isBlank ? undefined : "cell"}
      >
        {who}
      </span>
      {!spansRow && (
        <span className="ladder-amount" role={isBlank ? undefined : "cell"}>
          {amount}
        </span>
      )}
    </div>
  );
}

function useBidderLabel() {
  const t = useTranslations("common.ladder");

  return (bid: LadderBid): string => {
    if (bid.isMine) {
      return bid.isAnonymous || bid.bidderName === null
        ? t("youAnonymous")
        : t("you");
    }
    return bid.bidderName ?? t("anonymous");
  };
}

function rowMotion(
  bidId: string,
  strikingId: string | null,
  writingId: string | null,
): LadderRowMotion {
  if (bidId === strikingId) return "striking";
  if (bidId === writingId) return "writing";
  return null;
}

function resolveStanding(
  standing: LadderStanding | undefined,
  current: LadderBid | undefined,
): LadderStanding {
  if (standing !== undefined) return standing;
  return current?.isMine ? "leading" : null;
}

export function BidLadder({
  lines,
  startingBid,
  currencySymbol,
  currencyCode,
  resolveCurrencyProfile,
  standing,
  className,
}: BidLadderProps) {
  const t = useTranslations("common.ladder");
  const bidderLabel = useBidderLabel();
  const written = useLadderWrite(lines.slice(0, LADDER_LENGTH));
  const shown = written.lines.slice(0, LADDER_LENGTH);
  const oldestFirst = [...shown].reverse();
  const padding = PADDING_ORDER.slice(0, LADDER_LENGTH - oldestFirst.length);
  const current = shown[0];
  const currentStanding = resolveStanding(standing, current);

  const formatAmount = (
    amount: number,
    enteredRepresentation: unknown,
    currencyProfileId: string | null,
  ) =>
    formatAuctionBidDisplay({
      amount,
      enteredRepresentation,
      profile: currencyProfileId
        ? (resolveCurrencyProfile?.(currencyProfileId) ?? null)
        : null,
      fallbackSymbol: currencySymbol,
    });

  const paddingRow = (kind: PaddingKind) => {
    if (kind === "empty") {
      return (
        <LadderRow
          key="starting-bid"
          kind="empty"
          who={t("startingBid", {
            amount: formatAmount(startingBid, null, null),
          })}
        />
      );
    }
    if (kind === "blank") {
      return <LadderRow key="blank" kind="blank" who={" "} amount="" />;
    }
    return (
      <LadderRow key="be-first" kind="first" who={t("beFirst")} amount="–" />
    );
  };

  return (
    <div className={joinClasses("ladder", className)} role="table">
      <LadderHeader currencyCode={currencyCode} />
      {padding.map(paddingRow)}
      {oldestFirst.map((bid) => {
        const motion = rowMotion(bid.id, written.strikingId, written.writingId);
        const isCurrent = bid === current && motion !== "striking";
        return (
          <LadderRow
            key={bid.id}
            kind={isCurrent ? "current" : "old"}
            who={bidderLabel(bid)}
            amount={formatAmount(
              bid.amount,
              bid.enteredRepresentation,
              bid.currencyProfileId,
            )}
            standing={isCurrent ? currentStanding : null}
            motion={motion}
          />
        );
      })}
    </div>
  );
}
