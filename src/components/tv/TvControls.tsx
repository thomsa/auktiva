import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

interface TvControlsProps {
  auctionId: string;
}

function subscribeToFullscreen(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}

function subscribeToNothing() {
  return () => {};
}

function isFullscreenEnabled() {
  return document.fullscreenEnabled === true;
}

function isFullscreen() {
  return document.fullscreenElement !== null;
}

function falseOnServer() {
  return false;
}

function toggleFullscreen() {
  const request = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  void request.catch(() => undefined);
}

function FullscreenButton() {
  const t = useTranslations("auction.tv");
  const enabled = useSyncExternalStore(
    subscribeToNothing,
    isFullscreenEnabled,
    falseOnServer,
  );
  const active = useSyncExternalStore(
    subscribeToFullscreen,
    isFullscreen,
    falseOnServer,
  );

  if (!enabled) return null;

  return (
    <button type="button" className="btn btn-sm" onClick={toggleFullscreen}>
      <span
        className={`size-4 ${
          active
            ? "icon-[tabler--arrows-minimize]"
            : "icon-[tabler--arrows-maximize]"
        }`}
        aria-hidden="true"
      ></span>
      {active ? t("exitFullScreen") : t("fullScreen")}
    </button>
  );
}

export function TvControls({ auctionId }: TvControlsProps) {
  const t = useTranslations("auction.tv");

  return (
    <div className="tv-controls" role="group" aria-label={t("controls")}>
      <FullscreenButton />
      <Link href={`/auctions/${auctionId}`} className="btn btn-sm">
        <span
          className="icon-[tabler--arrow-left] size-4"
          aria-hidden="true"
        ></span>
        {t("back")}
      </Link>
    </div>
  );
}
