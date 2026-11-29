"use client";

import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslations } from "next-intl";

export type NavSection =
  | "dashboard"
  | "listings"
  | "history"
  | "settings"
  | "admin";

/**
 * Which navigation section a route belongs to. Auction and item pages count
 * as the Dashboard section. With `hasAdminSection` (the top bar, which has an
 * Auction admin link) `/auctions/admin` is its own section; the tab bar has
 * no Admin tab, so there it stays under Dashboard as before.
 */
export function isNavSectionActive(
  pathname: string,
  section: NavSection,
  { hasAdminSection = false }: { hasAdminSection?: boolean } = {},
): boolean {
  const isAdminPage = pathname === "/auctions/admin";
  switch (section) {
    case "dashboard":
      return (
        pathname === "/dashboard" ||
        (pathname.startsWith("/auctions") && !(hasAdminSection && isAdminPage))
      );
    case "listings":
      return pathname === "/listings";
    case "history":
      return pathname === "/history";
    case "settings":
      return pathname === "/settings";
    case "admin":
      return hasAdminSection && isAdminPage;
  }
}

const tabs: {
  href: string;
  section: NavSection;
  icon: string;
  labelKey: "dashboard" | "myListings" | "myBids" | "profile";
}[] = [
  {
    href: "/dashboard",
    section: "dashboard",
    icon: "icon-[tabler--layout-dashboard]",
    labelKey: "dashboard",
  },
  {
    href: "/listings",
    section: "listings",
    icon: "icon-[tabler--tag]",
    labelKey: "myListings",
  },
  {
    href: "/history",
    section: "history",
    icon: "icon-[tabler--gavel]",
    labelKey: "myBids",
  },
  {
    href: "/settings",
    section: "settings",
    icon: "icon-[tabler--user]",
    labelKey: "profile",
  },
];

export function MobileBottomNav() {
  const t = useTranslations("nav");
  const router = useRouter();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-hair bg-base-100 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden">
      <div className="grid h-16 grid-cols-4">
        {tabs.map((tab) => {
          const current = isNavSectionActive(router.pathname, tab.section);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={current ? "page" : undefined}
              className={`flex min-w-0 flex-col items-center justify-start gap-[3px] px-0.5 pt-[9px] text-[11px] leading-tight font-semibold transition-[color,background-color] duration-180 ease-paper ${
                current ? "text-pen" : "text-ink-3 hover:text-base-content"
              }`}
            >
              <span
                className={`${tab.icon} size-[22px] shrink-0`}
                aria-hidden="true"
              />
              {/* Long labels (pl "Moje przedmioty") take a second line
                  rather than truncating. Icons sit 9px from the top so they
                  line up across tabs, and two lines still fit the 64px bar. */}
              <span className="line-clamp-2 max-w-full text-center leading-[1.1] [overflow-wrap:anywhere] [text-wrap:balance]">
                {t(tab.labelKey)}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
