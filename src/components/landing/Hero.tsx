import Link from "next/link";
import { type RefObject, useRef } from "react";
import { useTranslations } from "next-intl";
import { PaperSnow } from "@/components/seasonal";
import packageJson from "../../../package.json";
import { HeroExampleTicket } from "./HeroExampleTicket";

function DemoDialog({
  dialogRef,
  videoRef,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const t = useTranslations("landing.hero");

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="landing-demo-title"
      onClose={() => videoRef.current?.pause()}
    >
      <div className="modal-box w-full max-w-7xl border border-hair bg-base-100 p-0">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-hair bg-base-100 px-5 py-3">
          <h2 id="landing-demo-title" className="text-lg font-black">
            {t("demoTitle")}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn btn-ghost btn-circle size-11 text-ink-2"
            aria-label={t("close")}
          >
            <span className="icon-[tabler--x] size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center justify-center p-4">
          <video
            ref={videoRef}
            src="/pictures/auktiva-demo.mp4"
            className="max-h-[75vh] w-full rounded-box"
            controls
            playsInline
            preload="none"
          >
            {t("videoNotSupported")}
          </video>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button aria-hidden="true" tabIndex={-1}>
          {t("close")}
        </button>
      </form>
    </dialog>
  );
}

export function Hero() {
  const t = useTranslations("landing.hero");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const openDemo = () => {
    dialogRef.current?.showModal();
    void videoRef.current?.play().catch(() => undefined);
  };

  return (
    <section
      className="season-hero landing-hero"
      aria-labelledby="landing-hero-title"
    >
      <div className="landing-wrap landing-hero-grid landing-hero-enter">
        <div>
          <p className="landing-hero-badge">
            <span className="landing-hero-badge-dot" aria-hidden="true" />
            {t("badge", { version: packageJson.version })}
          </p>

          <h1 id="landing-hero-title" className="landing-hero-title">
            {t("title")} <br />
            <span className="landing-hero-mark">
              {t("titleHighlight")}
              <svg
                className="landing-hero-mark-stroke"
                viewBox="0 0 300 20"
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M4 14 C 70 6, 160 4, 296 9" />
              </svg>
            </span>
          </h1>

          <p className="landing-hero-lead">{t("description")}</p>

          <div className="landing-hero-actions">
            <Link
              href="/register"
              className="btn btn-primary btn-lg max-sm:w-full"
            >
              <span
                className="icon-[tabler--gavel] size-5"
                aria-hidden="true"
              />
              {t("startAuction")}
            </Link>
            <a
              href="https://github.com/thomsa/auktiva"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-lg max-sm:w-full"
            >
              <span
                className="icon-[tabler--brand-github] size-5"
                aria-hidden="true"
              />
              {t("viewOnGithub")}
            </a>
          </div>

          <button
            type="button"
            onClick={openDemo}
            className="btn btn-ghost mt-3.5 -ms-3 min-h-11"
          >
            <span
              className="icon-[tabler--player-play] size-5"
              aria-hidden="true"
            />
            {t("showDemo")}
          </button>
        </div>

        <HeroExampleTicket />
      </div>

      <DemoDialog dialogRef={dialogRef} videoRef={videoRef} />
      <PaperSnow />
    </section>
  );
}
