import { useLocale, useTranslations } from "next-intl";
import {
  formatDashboardAmount,
  type DashboardTally as DashboardTallyValues,
} from "./dashboard-tally";

interface DashboardTallyProps {
  tally: DashboardTallyValues;
}

export function DashboardTally({ tally }: DashboardTallyProps) {
  const t = useTranslations("dashboard.stats");
  const locale = useLocale();

  return (
    <dl className="dash-tally" lang={locale}>
      <div>
        <dt>{t("totalBids")}</dt>
        <dd>{tally.totalBids}</dd>
      </div>
      <div>
        <dt>{t("totalBidAmount")}</dt>
        <dd className="dash-tally-amounts">
          {tally.currencyTotals.map((entry) => (
            <span key={entry.code}>
              {formatDashboardAmount(entry.total, entry.symbol)}
            </span>
          ))}
        </dd>
      </div>
      <div>
        <dt>{t("itemsBidOn")}</dt>
        <dd>{tally.itemsBidOn}</dd>
      </div>
      <div>
        <dt>{t("currentlyWinning")}</dt>
        <dd className="dash-tally-win">{tally.currentlyWinning}</dd>
      </div>
    </dl>
  );
}
