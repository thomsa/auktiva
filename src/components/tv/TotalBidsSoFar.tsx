import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  formatAuctionAmount,
  type CurrencyDisplayProfile,
} from "@/lib/currency-display";
import type { TopBidTotal } from "./tv-totals";

export type ResolveCurrencyByCode = (
  currencyCode: string,
  currencySymbol: string,
) => CurrencyDisplayProfile;

interface TotalBidsSoFarProps {
  totals: readonly TopBidTotal[];
  resolveCurrency: ResolveCurrencyByCode;
}

const COUNT_UP_SECONDS = 1.1;
const COUNT_UP_EASE = [0.16, 1, 0.3, 1] as const;

function useCountUp(target: number): number {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);

  useEffect(() => {
    if (reduceMotion) {
      shownRef.current = target;
      return;
    }
    const controls = animate(shownRef.current, target, {
      duration: COUNT_UP_SECONDS,
      ease: COUNT_UP_EASE,
      onUpdate: (value) => {
        shownRef.current = value;
        setShown(value);
      },
    });
    return () => controls.stop();
  }, [target, reduceMotion]);

  return reduceMotion ? target : shown;
}

function CountingFigure({
  total,
  profile,
}: {
  total: number;
  profile: CurrencyDisplayProfile;
}) {
  const shown = useCountUp(total);

  return (
    <span className="tv-total-figure">
      <span aria-hidden="true">{formatAuctionAmount(shown, profile)}</span>
      <span className="sr-only">{formatAuctionAmount(total, profile)}</span>
    </span>
  );
}

export function TotalBidsSoFar({
  totals,
  resolveCurrency,
}: TotalBidsSoFarProps) {
  const t = useTranslations("auction.tv");

  return (
    <div className="tv-total">
      <p className="tv-total-label">{t("totalBidsSoFar")}</p>
      <p
        className={
          totals.length > 1 ? "tv-total-amounts is-mixed" : "tv-total-amounts"
        }
      >
        {totals.map((entry) => (
          <CountingFigure
            key={entry.currencyCode}
            total={entry.total}
            profile={resolveCurrency(entry.currencyCode, entry.currencySymbol)}
          />
        ))}
      </p>
      <p className="tv-total-note">{t("totalNote")}</p>
    </div>
  );
}
