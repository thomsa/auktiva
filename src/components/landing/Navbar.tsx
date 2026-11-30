import Link from "next/link";
import {
  type FocusEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "@/components/providers/theme-provider";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { BrandSprig, SeasonGarland } from "@/components/seasonal";

const DESKTOP_NAV_QUERY = "(min-width: 1024px)";
const DOCS_URL = "https://docs.auktiva.org";
const MENU_ID = "landing-menu";

interface NavItem {
  href: string;
  labelKey: "features" | "howItWorks" | "docs";
  external?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/#features", labelKey: "features" },
  { href: "/#how-it-works", labelKey: "howItWorks" },
  { href: DOCS_URL, labelKey: "docs", external: true },
];

export function LandingBrand() {
  const t = useTranslations("common");

  return (
    <Link href="/" className="landing-brand">
      <span className="landing-brand-mark">
        <svg
          className="landing-brand-ring"
          viewBox="0 0 54 48"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M30 5.5C17 4.6 6.2 11.5 4.6 22.4 3.1 33.2 12.8 43.1 26.6 43.4 40.1 43.7 50.2 35.6 49.6 24.6 49.1 14.2 39.6 6.8 27.4 6.5 21.9 6.4 16.8 7.8 13.2 10.4" />
        </svg>
        <span
          className="icon-[tabler--gavel] landing-brand-gavel"
          aria-hidden="true"
        />
        <BrandSprig />
      </span>
      {t("appName")}
    </Link>
  );
}

function NavItemLink({
  item,
  className,
  onNavigate,
}: {
  item: NavItem;
  className: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav");

  if (item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={onNavigate}
      >
        {t(item.labelKey)}
      </a>
    );
  }
  return (
    <Link href={item.href} className={className} onClick={onNavigate}>
      {t(item.labelKey)}
    </Link>
  );
}

function subscribeToNothing() {
  return () => undefined;
}

function isClient() {
  return true;
}

function isServer() {
  return false;
}

function ThemeToggle() {
  const t = useTranslations("theme");
  const { setTheme, resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribeToNothing, isClient, isServer);

  if (!mounted) {
    return <span className="size-11 shrink-0" aria-hidden="true" />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="btn btn-ghost btn-circle size-11 text-ink-2"
      aria-label={t("dark")}
      aria-pressed={isDark}
    >
      <span
        className={`${isDark ? "icon-[tabler--sun]" : "icon-[tabler--moon]"} size-5`}
        aria-hidden="true"
      />
    </button>
  );
}

function useLandingMenu(
  buttonRef: RefObject<HTMLButtonElement | null>,
  menuRef: RefObject<HTMLElement | null>,
) {
  const [open, setOpen] = useState(false);

  const close = useCallback(() => setOpen(false), []);

  const closeAndRefocus = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, [buttonRef]);

  useEffect(() => {
    if (!open) {
      return;
    }
    menuRef.current?.querySelector<HTMLElement>("a, button")?.focus();

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeAndRefocus();
      }
    };
    const desktop = window.matchMedia(DESKTOP_NAV_QUERY);
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", close);
    return () => {
      root.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", close);
    };
  }, [open, close, closeAndRefocus, menuRef]);

  const closeWhenFocusLeaves = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && !event.currentTarget.contains(next)) {
      close();
    }
  };

  return {
    open,
    toggle: () => setOpen((value) => !value),
    close,
    closeWhenFocusLeaves,
  };
}

export function Navbar() {
  const t = useTranslations("nav");
  const tLanding = useTranslations("landing.nav");
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const menu = useLandingMenu(menuButtonRef, menuRef);

  return (
    <>
      <header className="landing-nav" onBlur={menu.closeWhenFocusLeaves}>
        <div className="landing-nav-bar">
          <LandingBrand />

          <nav
            className="landing-nav-links"
            aria-label={tLanding("mainNavigation")}
          >
            {NAV_ITEMS.map((item) => (
              <NavItemLink
                key={item.labelKey}
                item={item}
                className="landing-nav-link"
              />
            ))}
          </nav>

          <span className="landing-nav-spacer" />

          <LanguageSwitcher compact />
          <ThemeToggle />

          <div className="landing-nav-actions">
            <Link href="/login" className="btn btn-ghost">
              {t("signIn")}
            </Link>
            <Link href="/register" className="btn btn-primary">
              {t("getStarted")}
            </Link>
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            className="btn btn-ghost btn-circle size-11 text-ink-2 lg:hidden"
            aria-expanded={menu.open}
            aria-controls={menu.open ? MENU_ID : undefined}
            aria-label={
              menu.open ? tLanding("closeMenu") : tLanding("openMenu")
            }
            onClick={menu.toggle}
          >
            <span
              className={`${menu.open ? "icon-[tabler--x]" : "icon-[tabler--menu-2]"} size-6`}
              aria-hidden="true"
            />
          </button>
        </div>

        {menu.open && (
          <nav
            ref={menuRef}
            id={MENU_ID}
            className="landing-menu"
            aria-label={tLanding("mainNavigation")}
          >
            {NAV_ITEMS.map((item) => (
              <NavItemLink
                key={item.labelKey}
                item={item}
                className="landing-menu-link"
                onNavigate={menu.close}
              />
            ))}
            <div className="landing-menu-actions">
              <Link href="/login" className="btn btn-lg" onClick={menu.close}>
                {t("signIn")}
              </Link>
              <Link
                href="/register"
                className="btn btn-primary btn-lg"
                onClick={menu.close}
              >
                {t("getStarted")}
              </Link>
            </div>
          </nav>
        )}
      </header>
      <SeasonGarland placement="landing" />
    </>
  );
}
