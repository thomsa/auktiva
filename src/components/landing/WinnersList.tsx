import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatLotNumber } from "@/lib/lot-number";

type ExampleItemKey =
  | "quilt"
  | "violin"
  | "balanceBike"
  | "laceShawl"
  | "christmasCake"
  | "cameraLens";

type ExampleResult =
  | { lot: number; item: ExampleItemKey; winner: string; bid: number }
  | { lot: number; item: ExampleItemKey; anonymous: true; bid: number }
  | { lot: number; item: ExampleItemKey; noBids: true };

const EXAMPLE_RESULTS: readonly ExampleResult[] = [
  { lot: 22, item: "violin", winner: "Peter H.", bid: 240 },
  { lot: 12, item: "quilt", winner: "Jonas W.", bid: 185 },
  { lot: 18, item: "laceShawl", anonymous: true, bid: 90 },
  { lot: 7, item: "balanceBike", winner: "Anna R.", bid: 65 },
  { lot: 30, item: "christmasCake", winner: "Márta K.", bid: 55 },
  { lot: 3, item: "cameraLens", noBids: true },
];

function useEuroFormat() {
  const locale = useLocale();
  return useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 0,
      }),
    [locale],
  );
}

export function WinnersList() {
  const t = useTranslations("landing.winners");
  const tLadder = useTranslations("common.ladder");
  const euro = useEuroFormat();

  const winnerName = (result: ExampleResult) => {
    if ("noBids" in result) {
      return t("noWinner");
    }
    if ("anonymous" in result) {
      return tLadder("anonymous");
    }
    return result.winner;
  };

  return (
    <section className="landing-screen" aria-labelledby="winners-title">
      <div className="landing-wrap landing-split landing-split--centre winners-split">
        <div>
          <h2 id="winners-title" className="landing-heading">
            {t("heading")}
          </h2>
          <p className="landing-lead">{t("lead")}</p>
          <p className="winners-note">
            <span
              className="icon-[tabler--file-spreadsheet] size-5"
              aria-hidden="true"
            />
            {t("exportNote")}
          </p>
        </div>

        <div className="landing-sheet winners-sheet">
          <table className="winners-table">
            <caption className="winners-caption">{t("caption")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("columns.lot")}</th>
                <th scope="col">{t("columns.item")}</th>
                <th scope="col" className="winners-winner">
                  {t("columns.winner")}
                </th>
                <th scope="col" className="winners-bid">
                  {t("columns.winningBid")}
                </th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLE_RESULTS.map((result) => {
                const unsold = "noBids" in result;
                return (
                  <tr
                    key={result.lot}
                    className={unsold ? "is-unsold" : undefined}
                  >
                    <td className="winners-lot">
                      {formatLotNumber(result.lot)}
                    </td>
                    <th scope="row" className="winners-item">
                      {t(`items.${result.item}`)}
                    </th>
                    <td className="winners-winner">{winnerName(result)}</td>
                    <td className="winners-bid">
                      {"noBids" in result
                        ? t("noBids")
                        : euro.format(result.bid)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
