import { useTranslations } from "next-intl";
import { LANDING_PHOTOS, type LandingPhotoKey } from "./landing-photos";

const USE_CASES: ReadonlyArray<{ key: string; photo: LandingPhotoKey }> = [
  { key: "charity", photo: "honey" },
  { key: "declutter", photo: "balanceBike" },
  { key: "family", photo: "lace" },
  { key: "office", photo: "lens" },
];

export function UseCases() {
  const t = useTranslations("landing.useCases");

  return (
    <section className="landing-screen" aria-labelledby="use-cases-title">
      <div className="landing-wrap">
        <div className="use-head">
          <h2 id="use-cases-title" className="landing-heading">
            {t("sectionTitle")} {t("sectionTitleHighlight")}
          </h2>
          <p className="landing-lead">{t("sectionDescription")}</p>
        </div>

        <ul className="use-grid">
          {USE_CASES.map((useCase) => {
            const photo = LANDING_PHOTOS[useCase.photo];
            return (
              <li key={useCase.key} className="landing-sheet use-card">
                <div className="use-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={t(`${useCase.key}.photoAlt`)}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="use-body">
                  <h3 className="use-title">{t(`${useCase.key}.title`)}</h3>
                  <p className="use-text">{t(`${useCase.key}.description`)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
