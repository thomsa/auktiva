import Image from "next/image";
import Link from "next/link";
import { GetStaticProps } from "next";
import { useTranslations } from "next-intl";
import { SEO, SITE_URL } from "@/components/common";
import { getMessages, Locale } from "@/i18n";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import {
  LANDING_PHOTO_LIST,
  type LandingPhoto,
} from "@/components/landing/landing-photos";

function PhotoCredit({ photo }: { photo: LandingPhoto }) {
  const t = useTranslations("credits");

  return (
    <li className="landing-credits-item">
      <div className="landing-credits-thumb">
        <Image
          src={photo.src}
          width={photo.width}
          height={photo.height}
          alt=""
          sizes="240px"
        />
      </div>
      <div className="min-w-0">
        <h2 className="landing-credits-name">{photo.title}</h2>
        <dl className="landing-credits-facts">
          <dt>{t("author")}</dt>
          <dd>{photo.author}</dd>
          <dt>{t("licence")}</dt>
          <dd>
            <a
              href={photo.licenceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {photo.licence}
            </a>
          </dd>
          <dt>{t("source")}</dt>
          <dd>
            <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">
              {t("viewOnCommons")}
            </a>
          </dd>
        </dl>
      </div>
    </li>
  );
}

export default function CreditsPage() {
  const t = useTranslations("credits");

  return (
    <>
      <SEO
        title={t("title")}
        description={t("metaDescription")}
        canonical={`${SITE_URL}/credits`}
      />

      <div className="min-h-screen bg-base-200 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-base-content">
        <Navbar />

        <main className="season-hero landing-credits">
          <div className="landing-wrap">
            <Link href="/" className="landing-credits-back">
              <span
                className="icon-[tabler--arrow-left] size-4"
                aria-hidden="true"
              />
              {t("back")}
            </Link>
            <h1 className="landing-credits-title">{t("title")}</h1>
            <p className="landing-credits-intro">{t("intro")}</p>

            <ul className="landing-credits-sheet">
              {LANDING_PHOTO_LIST.map((photo) => (
                <PhotoCredit key={photo.id} photo={photo} />
              ))}
            </ul>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const messages = await getMessages(locale as Locale);
  return {
    props: {
      messages,
    },
  };
};
