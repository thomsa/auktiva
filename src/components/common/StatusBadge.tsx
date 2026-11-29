import { ReactNode } from "react";
import { useTranslations } from "next-intl";

/*
 * A rubber stamp for bid and item standings (DESIGN.md, Status stamps).
 * The text and the 1.5px border share one status colour, and every stamp
 * carries a label (most also an icon), so colour is never the only signal.
 */

type StampStatus = "winning" | "won" | "outbid" | "lost" | "ended" | "active";
type StampVariant = "draft" | "mine" | "role";
type StampSize = "xs" | "sm" | "md";

interface StampCommonProps {
  size?: StampSize;
  showIcon?: boolean;
  /**
   * A 20px square marker with the icon only, for corners of thumbnails and
   * other tight spots. The label stays as visually hidden text and a title,
   * so the meaning is still read out and shown on hover.
   */
  iconOnly?: boolean;
  className?: string;
}

interface StatusStampProps extends StampCommonProps {
  status: StampStatus;
  variant?: never;
  /**
   * Overrides the default label from the `status` messages, for stamps
   * that speak about an auction rather than an item (for example
   * `auction.card.ended`), so the wording and grammatical gender match.
   */
  label?: ReactNode;
}

interface VariantStampProps extends StampCommonProps {
  status?: never;
  /** Draft, Your listing (`mine`) or a member role. */
  variant: StampVariant;
  /** The translated label, from the caller's existing translation key. */
  label: ReactNode;
}

type StatusBadgeProps = StatusStampProps | VariantStampProps;

interface StampStyle {
  className: string;
  icon: string | null;
}

const statusStyles: Record<StampStatus, StampStyle & { labelKey: string }> = {
  winning: {
    className: "text-success bg-win-wash",
    icon: "icon-[tabler--trophy]",
    labelKey: "winning",
  },
  won: {
    className: "text-success bg-win-wash",
    icon: "icon-[tabler--crown]",
    labelKey: "won",
  },
  outbid: {
    className: "text-warning bg-outbid-wash",
    icon: "icon-[tabler--alert-triangle]",
    labelKey: "outbid",
  },
  lost: {
    className: "text-ink-3 bg-base-100 border-dashed",
    icon: "icon-[tabler--x]",
    labelKey: "lost",
  },
  ended: {
    className: "text-closed bg-base-100",
    icon: "icon-[tabler--flag]",
    labelKey: "ended",
  },
  // The Live stamp: pen on the blue wash, with a dot in place of an icon
  active: { className: "text-pen bg-pen-wash", icon: null, labelKey: "live" },
};

const variantStyles: Record<StampVariant, StampStyle> = {
  draft: {
    className: "text-warning bg-base-100 border-dashed",
    icon: "icon-[tabler--eye-off]",
  },
  mine: { className: "text-marker bg-base-100", icon: null },
  role: { className: "text-ink-2 bg-base-100", icon: null },
};

const sizeClasses: Record<StampSize, { stamp: string; icon: string }> = {
  xs: { stamp: "h-5 px-1.5 gap-1 text-[10px]", icon: "size-[11px]" },
  sm: { stamp: "h-6 px-2 gap-[5px] text-[11px]", icon: "size-[13px]" },
  md: { stamp: "h-7 px-2.5 gap-1.5 text-xs", icon: "size-3.5" },
};

export function StatusBadge(props: StatusBadgeProps) {
  const {
    size = "sm",
    showIcon = true,
    iconOnly = false,
    className = "",
  } = props;
  const t = useTranslations("status");

  let style: StampStyle;
  let label: ReactNode;
  if (props.variant !== undefined) {
    style = variantStyles[props.variant];
    label = props.label;
  } else {
    const config = statusStyles[props.status];
    style = config;
    label = props.label ?? t(config.labelKey);
  }
  const isLive = props.variant === undefined && props.status === "active";
  const sizing = sizeClasses[size];

  if (iconOnly) {
    return (
      <span
        title={typeof label === "string" ? label : undefined}
        className={`inline-grid size-5 shrink-0 place-items-center rounded-selector border-[1.5px] border-current ${style.className} ${className}`}
      >
        {style.icon ? (
          <span
            aria-hidden="true"
            className={`${style.icon} size-[11px]`}
          ></span>
        ) : (
          <span
            aria-hidden="true"
            className={`size-[7px] rounded-full bg-current ${isLive ? "animate-pulse motion-reduce:animate-none" : ""}`}
          ></span>
        )}
        <span className="sr-only">{label}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-selector border-[1.5px] border-current font-extrabold uppercase leading-none tracking-[0.08em] ${sizing.stamp} ${style.className} ${className}`}
    >
      {isLive && (
        // Pulses like a recording light; holds still under reduced motion
        <span
          aria-hidden="true"
          className="size-[7px] shrink-0 rounded-full bg-current animate-pulse motion-reduce:animate-none"
        ></span>
      )}
      {showIcon && style.icon && (
        <span
          aria-hidden="true"
          className={`${style.icon} ${sizing.icon} shrink-0`}
        ></span>
      )}
      {label}
    </span>
  );
}

export type { StatusBadgeProps };
