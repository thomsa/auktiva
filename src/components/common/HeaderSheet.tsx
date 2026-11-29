import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { HeaderHolly } from "@/components/seasonal";

interface HeaderSheetProps extends ComponentPropsWithoutRef<"section"> {
  children: ReactNode;
}

/**
 * The page header sheet: a white sheet with a hairline border and soft lift
 * that opens the dashboard, auction, My bids, My listings and auction admin
 * pages and holds the page title and its header content.
 *
 * It is `relative` and does not clip its overflow, so seasonal decoration
 * (holly) can sit on its edge. Decorations mount as the first child, inside
 * this component, so call sites stay unchanged.
 */
export function HeaderSheet({
  children,
  className = "",
  ...props
}: HeaderSheetProps) {
  return (
    <section
      {...props}
      className={`relative rounded-box border border-hair bg-base-100 p-5 shadow-lift sm:px-7 sm:py-6 ${className}`}
    >
      {/* Seasonal mount point: header holly. */}
      <HeaderHolly />
      {children}
    </section>
  );
}

interface HeaderSheetIconProps {
  /** An Iconify class, for example `icon-[tabler--gavel]`. */
  icon: string;
  className?: string;
}

/** The pen-wash tile with a pen icon beside a header sheet's title. */
export function HeaderSheetIcon({
  icon,
  className = "",
}: HeaderSheetIconProps) {
  return (
    <span
      className={`grid size-12 shrink-0 place-items-center rounded-box bg-pen-wash text-pen ${className}`}
      aria-hidden="true"
    >
      <span className={`${icon} size-7`} />
    </span>
  );
}
