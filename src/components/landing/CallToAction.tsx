"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

const INSTALL_COMMAND =
  "curl -fsSL https://raw.githubusercontent.com/thomsa/auktiva/main/scripts/install.sh | bash";
const COPIED_RESET_MS = 2000;

function useCopyToClipboard(text: string) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return { copied, copy };
}

export function CallToAction() {
  const t = useTranslations("landing.cta");
  const { copied, copy } = useCopyToClipboard(INSTALL_COMMAND);

  return (
    <section
      className="landing-screen landing-screen--sheet"
      aria-labelledby="cta-title"
    >
      <div className="landing-wrap cta-stack">
        <div className="cta-band">
          <div>
            <h2 id="cta-title" className="landing-heading">
              {t("title")}
            </h2>
            <p className="cta-band-text">{t("description")}</p>
          </div>
          <Link
            href="/register"
            className="btn btn-lg cta-band-action bg-white text-primary"
          >
            <span className="icon-[tabler--gavel] size-5" aria-hidden="true" />
            {t("getStarted")}
          </Link>
        </div>

        <div className="selfhost">
          <div>
            <h3 className="selfhost-title">{t("selfHostTitle")}</h3>
            <p className="selfhost-text">{t("selfHostDescription")}</p>
            <p className="selfhost-text">
              {t.rich("seeDocumentation", {
                link: (chunks) => (
                  <Link
                    href="https://docs.auktiva.org/developers"
                    className="link link-primary"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </div>

          <div className="term">
            <code className="term-command">{INSTALL_COMMAND}</code>
            <button type="button" className="btn btn-sm" onClick={copy}>
              <span
                className={`${copied ? "icon-[tabler--check]" : "icon-[tabler--copy]"} size-4`}
                aria-hidden="true"
              />
              {copied ? t("copied") : t("copyCommand")}
            </button>
            <span className="sr-only" role="status" aria-live="polite">
              {copied ? t("copied") : ""}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
