import { useTranslations } from "next-intl";

const FEATURES = [
  { key: "realTimeBidding", icon: "icon-[tabler--bolt]" },
  { key: "privateSecure", icon: "icon-[tabler--shield-lock]" },
  { key: "multiCurrency", icon: "icon-[tabler--world]" },
  { key: "smartNotifications", icon: "icon-[tabler--bell-ringing]" },
  { key: "richMedia", icon: "icon-[tabler--photo]" },
  { key: "offlineExchange", icon: "icon-[tabler--heart-handshake]" },
] as const;

export function FeatureGrid() {
  const t = useTranslations("landing.features");

  return (
    <section
      id="features"
      className="landing-screen landing-screen--sheet"
      aria-labelledby="features-title"
    >
      <div className="landing-wrap landing-split">
        <div>
          <h2 id="features-title" className="landing-heading">
            {t("sectionTitle")} {t("sectionTitleHighlight")}
          </h2>
          <p className="landing-lead">{t("sectionDescription")}</p>
        </div>

        <ul className="feature-list">
          {FEATURES.map((feature) => (
            <li key={feature.key} className="feature-row">
              <span className="feature-icon" aria-hidden="true">
                <span className={`${feature.icon} size-[21px]`} />
              </span>
              <div>
                <h3 className="feature-title">{t(`${feature.key}.title`)}</h3>
                <p className="feature-text">
                  {t(`${feature.key}.description`)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
