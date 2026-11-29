import Link from "next/link";
import { useRouter } from "next/router";
import { signOut } from "next-auth/react";
import { useTheme } from "@/components/providers/theme-provider";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { MobileNotificationSheet } from "@/components/notifications/mobile-notification-sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import packageJson from "../../../package.json";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useNotifications } from "@/contexts/NotificationContext";
import { useAppContext } from "@/contexts/AppContext";
import { BrandSprig } from "@/components/seasonal";
import { isNavSectionActive, type NavSection } from "./mobile-bottom-nav";

interface NavbarProps {
  user: {
    id?: string;
    name?: string | null;
    email?: string | null;
  };
}

function DesktopNavLink({
  href,
  icon,
  label,
  current,
}: {
  href: string;
  icon: string;
  label: string;
  current: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      title={label}
      className={`relative inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-field text-sm font-semibold transition-[color,background-color] duration-180 ease-paper hover:bg-pen-wash hover:text-pen max-lg:w-10 lg:px-3 ${
        current
          ? "text-base-content after:absolute after:inset-x-2 after:-bottom-3 after:h-[3px] after:rounded-sm after:bg-pen lg:after:inset-x-3"
          : "text-ink-2"
      }`}
    >
      <span className={`${icon} size-[18px] shrink-0`} aria-hidden="true" />
      <span className="hidden whitespace-nowrap lg:inline">{label}</span>
    </Link>
  );
}

/**
 * The brand mark: a gavel inside the hand-drawn red marker ring. The ring is
 * the only marker-coloured element in the chrome (Red Marker Rule).
 */
function BrandMark() {
  return (
    <span className="relative grid h-[34px] w-9 shrink-0 place-items-center text-marker">
      <svg
        className="absolute inset-0 size-full"
        viewBox="0 0 54 48"
        fill="none"
        aria-hidden="true"
      >
        <path
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          d="M30 5.5C17 4.6 6.2 11.5 4.6 22.4 3.1 33.2 12.8 43.1 26.6 43.4 40.1 43.7 50.2 35.6 49.6 24.6 49.1 14.2 39.6 6.8 27.4 6.5 21.9 6.4 16.8 7.8 13.2 10.4"
        />
      </svg>
      <span
        className="icon-[tabler--gavel] relative size-[17px] -rotate-12 text-base-content transition-transform duration-300 ease-paper motion-safe:group-hover:-rotate-30"
        aria-hidden="true"
      />
      {/* Seasonal mount point: the brand sprig sits inside this relative
          wrapper, against the ring. */}
      <BrandSprig />
    </span>
  );
}

export function Navbar({ user }: NavbarProps) {
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const { setTheme, resolvedTheme } = useTheme();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mobileNotificationsOpen, setMobileNotificationsOpen] = useState(false);

  const { unreadCount } = useNotifications();
  const { isUserAuctionAdmin } = useAppContext();

  // The admin page is its own section here even before the admin status
  // loads, so Dashboard never flashes as current on /auctions/admin.
  const isCurrent = (section: NavSection) =>
    isNavSectionActive(router.pathname, section, { hasAdminSection: true });

  useEffect(() => {
    // This is an intentional hydration pattern to prevent SSR mismatch
    setMounted(true); // eslint-disable-line
  }, []);

  return (
    <nav className="sticky top-0 z-50 h-16 border-b border-hair bg-base-100">
      {/* The gutter never drops below the side safe area (iPhone landscape). */}
      <div className="mx-auto flex h-full w-full max-w-[1280px] items-center gap-1.5 pl-[max(clamp(16px,3vw,32px),env(safe-area-inset-left))] pr-[max(clamp(16px,3vw,32px),env(safe-area-inset-right))]">
        <Link
          href="/dashboard"
          className="group mr-auto flex shrink-0 items-center gap-2.5 rounded-field text-[21px] font-black tracking-[-0.02em] text-base-content md:mr-[18px]"
        >
          <BrandMark />
          {tCommon("appName")}
        </Link>

        {/* Desktop Navigation */}
        {/* Icon-only between md and lg so the bar never overlaps; the
            label returns from lg and names each link (aria-label, title). */}
        <div className="hidden min-w-0 items-center gap-0.5 md:flex">
          <DesktopNavLink
            href="/dashboard"
            icon="icon-[tabler--layout-dashboard]"
            label={t("dashboard")}
            current={isCurrent("dashboard")}
          />
          <DesktopNavLink
            href="/listings"
            icon="icon-[tabler--tag]"
            label={t("myListings")}
            current={isCurrent("listings")}
          />
          <DesktopNavLink
            href="/history"
            icon="icon-[tabler--gavel]"
            label={t("myBids")}
            current={isCurrent("history")}
          />
          {isUserAuctionAdmin && (
            <DesktopNavLink
              href="/auctions/admin"
              icon="icon-[tabler--shield-check]"
              label={t("adminPanel")}
              current={isCurrent("admin")}
            />
          )}
        </div>

        <span className="hidden flex-1 md:block" aria-hidden="true" />

        {/* Mobile Notification Bell. The label is visually hidden text, not
            aria-label, so the unread count is part of the button's name. */}
        <button
          type="button"
          onClick={() => setMobileNotificationsOpen(true)}
          className="btn btn-ghost btn-circle text-ink-2 md:hidden"
        >
          <span className="sr-only">{t("notifications")}</span>
          <span className="indicator">
            <span className="icon-[tabler--bell] size-6" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="indicator-item badge badge-primary badge-xs">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </span>
        </button>

        <div className="hidden items-center gap-1 md:flex">
          {/* Notifications */}
          <div className="text-ink-2">
            <NotificationBell />
          </div>

          {/* Theme Toggle */}
          {mounted && (
            <button
              type="button"
              className="btn btn-ghost btn-circle text-ink-2"
              onClick={() =>
                setTheme(resolvedTheme === "light" ? "dark" : "light")
              }
              aria-label="Toggle theme"
            >
              {resolvedTheme === "light" ? (
                <span
                  className="icon-[tabler--moon] size-5"
                  aria-hidden="true"
                />
              ) : (
                <span
                  className="icon-[tabler--sun] size-5"
                  aria-hidden="true"
                />
              )}
            </button>
          )}

          {/* User Menu */}
          <div className="dropdown dropdown-end ml-1">
            <button
              type="button"
              tabIndex={0}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-full py-1 pr-2 pl-1 text-sm font-semibold text-base-content transition-[color,background-color] duration-180 ease-paper hover:bg-pen-wash"
            >
              <UserAvatar name={user.name} email={user.email} size="sm" />
              {user.name && (
                <span className="hidden max-w-40 truncate xl:inline">
                  {user.name}
                </span>
              )}
              <span
                className="icon-[tabler--chevron-down] size-4 text-ink-3"
                aria-hidden="true"
              />
            </button>
            <ul
              tabIndex={0}
              className="menu dropdown-content z-50 mt-2 w-64 rounded-lg border border-hair bg-base-100 p-1.5 text-sm shadow-lift-hover"
            >
              <li className="menu-title mb-1 border-b border-hair px-3 py-2.5">
                <span className="block text-[13px] font-normal text-ink-3">
                  {t("signedInAs")}
                </span>
                <span className="block truncate text-sm font-bold text-base-content">
                  {user.email}
                </span>
              </li>
              <li>
                <Link href="/dashboard">
                  <span
                    className="icon-[tabler--layout-dashboard] size-4 text-ink-3"
                    aria-hidden="true"
                  />
                  {t("dashboard")}
                </Link>
              </li>
              <li>
                <Link href="/history">
                  <span
                    className="icon-[tabler--history] size-4 text-ink-3"
                    aria-hidden="true"
                  />
                  {t("bidHistory")}
                </Link>
              </li>
              <li>
                <Link href="/settings">
                  <span
                    className="icon-[tabler--settings] size-4 text-ink-3"
                    aria-hidden="true"
                  />
                  {t("settings")}
                </Link>
              </li>
              {isUserAuctionAdmin && (
                <li>
                  <Link href="/auctions/admin">
                    <span
                      className="icon-[tabler--shield-check] size-4 text-ink-3"
                      aria-hidden="true"
                    />
                    {t("adminPanel")}
                  </Link>
                </li>
              )}
              <li className="my-1 border-t border-hair" aria-hidden="true" />
              <li>
                <a
                  href="https://docs.auktiva.org/users"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span
                    className="icon-[tabler--book] size-4 text-ink-3"
                    aria-hidden="true"
                  />
                  {t("documentation")}
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/thomsa/auktiva/issues/new/choose"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span
                    className="icon-[tabler--message-report] size-4 text-ink-3"
                    aria-hidden="true"
                  />
                  {t("feedback")}
                </a>
              </li>
              <li className="my-1 border-t border-hair" aria-hidden="true" />
              <li>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                >
                  <span
                    className="icon-[tabler--logout] size-4 text-ink-3"
                    aria-hidden="true"
                  />
                  {t("signOut")}
                </button>
              </li>
              <li className="menu-title mt-1 text-center">
                <span className="font-mono text-[10px] text-ink-3">
                  v{packageJson.version}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Mobile Notification Sheet */}
      <MobileNotificationSheet
        isOpen={mobileNotificationsOpen}
        onClose={() => setMobileNotificationsOpen(false)}
      />
    </nav>
  );
}
