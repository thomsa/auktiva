import { useTranslations } from "next-intl";
import { LotMarker } from "@/components/paper";
import { HOW_IT_WORKS_STEP_KEYS } from "./how-it-works-steps";

export function HowItWorks() {
  const t = useTranslations("landing.howItWorks");
  const stepLabel = t("stepLabel");

  return (
    <section
      id="how-it-works"
      className="landing-screen landing-screen--sheet"
      aria-labelledby="how-it-works-title"
    >
      <div className="landing-wrap landing-split landing-split--centre">
        <div>
          <h2 id="how-it-works-title" className="landing-heading">
            {t("sectionTitle")} {t("sectionTitleHighlight")}
          </h2>
          <p className="landing-lead">{t("sectionDescription")}</p>
        </div>

        <div className="landing-sheet step-sheet">
          <ol className="step-list">
            {HOW_IT_WORKS_STEP_KEYS.map((key, index) => (
              <li key={key} className="step-row">
                <span className="step-marker" aria-hidden="true">
                  <LotMarker
                    number={index + 1}
                    label={stepLabel}
                    index={index}
                  />
                </span>
                <div>
                  <h3 className="step-title">{t(`${key}.title`)}</h3>
                  <p className="step-text">{t(`${key}.description`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
