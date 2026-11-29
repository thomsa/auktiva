import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

interface AuctionAccessLostProps {
  /** The auction's name, when the page knows it. */
  auctionName?: string | null;
}

/**
 * Shown in place of an auction or item page once the viewer is no longer a
 * member (the app answered 403), for example after an admin removed them.
 * It is announced and takes focus, so keyboard and screen reader users learn
 * why the page stopped updating.
 */
export function AuctionAccessLost({ auctionName }: AuctionAccessLostProps) {
  const t = useTranslations("auction");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="flex items-center justify-center min-h-[50vh] px-4 py-8">
      <section
        role="alert"
        aria-labelledby={headingId}
        className="card bg-base-100 shadow-xl border border-base-content/10 max-w-md w-full"
      >
        <div className="card-body items-center text-center">
          <div
            className="w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center mb-2"
            aria-hidden="true"
          >
            <span className="icon-[tabler--lock] size-8 text-warning"></span>
          </div>
          <h2
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="card-title text-lg outline-none"
          >
            {t("accessLost.title")}
          </h2>
          <p className="text-base-content/70 text-sm">
            {auctionName
              ? t("accessLost.message", { name: auctionName })
              : t("accessLost.messageUnnamed")}
          </p>
          <div className="card-actions mt-4 w-full">
            <Link href="/dashboard" className="btn btn-primary btn-lg w-full">
              <span
                className="icon-[tabler--layout-dashboard] size-5"
                aria-hidden="true"
              ></span>
              {t("accessLost.button")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
