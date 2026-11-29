import { ReactNode } from "react";
import { Navbar } from "@/components/layout/navbar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SeasonGarland } from "@/components/seasonal";

interface User {
  id: string;
  name: string | null;
  email: string;
}

interface PageLayoutProps {
  user: User;
  children: ReactNode;
  className?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "4xl" | "full";
  hideBottomNav?: boolean;
}

const maxWidthClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "4xl": "max-w-4xl",
  // The app wrap: 1280px, the same width as the top bar's content.
  full: "max-w-[1280px]",
};

export function PageLayout({
  user,
  children,
  className = "",
  maxWidth = "full",
  hideBottomNav = false,
}: PageLayoutProps) {
  // On phones the content clears the fixed tab bar (64px plus the bottom
  // safe area) with room to spare, so the last row stays tappable.
  const bottomPadding = hideBottomNav
    ? "pb-16"
    : "pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-16";

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-base-200">
      <Navbar user={user} />

      {/* `relative` so the seasonal garland mounts at the top of the page
          content and scrolls away with it. `season-page` is the hook for
          the garland's top padding in christmas.css. */}
      <main
        className={`season-page relative mx-auto w-full flex-1 pl-[max(clamp(16px,3vw,32px),env(safe-area-inset-left))] pr-[max(clamp(16px,3vw,32px),env(safe-area-inset-right))] pt-7 ${bottomPadding} ${maxWidthClasses[maxWidth]} ${className}`}
      >
        <SeasonGarland placement="bleed" />
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      {!hideBottomNav && <MobileBottomNav />}
    </div>
  );
}
