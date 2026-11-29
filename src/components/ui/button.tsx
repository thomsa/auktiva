import { ButtonHTMLAttributes, forwardRef, ReactNode } from "react";
import { useTranslations } from "next-intl";

type ButtonVariant =
  | "neutral"
  | "primary"
  | "secondary"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "error";

type ButtonStyle = "outline" | "dash" | "soft" | "ghost" | "link";

type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

type ButtonModifier = "wide" | "block" | "square" | "circle";

/*
 * Bid-sheet sizes that daisyUI's scale does not give: small buttons are 34px
 * with a 13px label, large ones 52px with a 16px label, 24px padding and an
 * 8px radius (circles stay round). They key off the class, so a size passed
 * through `className` gets them too, and they set daisyUI's own variables,
 * so a height utility on the element still wins. Colours, borders, the 40px
 * default and the press nudge come from theme.css.
 */
const SIZE_CLASSES = [
  "[&.btn-sm]:[--size:34px] [&.btn-sm]:[--fontsize:13px]",
  "[&.btn-lg]:[--size:52px] [&.btn-lg]:[--fontsize:1rem] [&.btn-lg]:[--btn-p:1.5rem]",
  "[&.btn-lg:not(.btn-circle)]:rounded-lg [&.btn-xl:not(.btn-circle)]:rounded-lg",
].join(" ");

interface ButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> {
  /** Text shown when not loading */
  children: ReactNode;
  /** Text shown when loading (defaults to "Loading...") */
  loadingText?: string;
  /** Whether the button is in loading state */
  isLoading?: boolean;
  /** Button color variant */
  variant?: ButtonVariant;
  /** Button style */
  buttonStyle?: ButtonStyle;
  /** Button size */
  size?: ButtonSize;
  /** Button modifier */
  modifier?: ButtonModifier;
  /** Icon to show before text (hidden when loading) */
  icon?: ReactNode;
  /** Icon to show after text (hidden when loading) */
  iconRight?: ReactNode;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      loadingText,
      isLoading = false,
      variant,
      buttonStyle,
      size,
      modifier,
      icon,
      iconRight,
      className = "",
      disabled,
      ...props
    },
    ref,
  ) => {
    const t = useTranslations("common");
    const variantClass = variant ? `btn-${variant}` : "";
    const styleClass = buttonStyle ? `btn-${buttonStyle}` : "";
    const sizeClass = size ? `btn-${size}` : "";
    const modifierClass = modifier ? `btn-${modifier}` : "";

    const classes = [
      "btn",
      SIZE_CLASSES,
      variantClass,
      styleClass,
      sizeClass,
      modifierClass,
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        {...props}
      >
        {isLoading ? (
          <>
            <span
              aria-hidden="true"
              className="loading loading-spinner loading-sm"
            ></span>
            {loadingText || t("loading")}
          </>
        ) : (
          <>
            {icon}
            {children}
            {iconRight}
          </>
        )}
      </button>
    );
  },
);

Button.displayName = "Button";

export { Button };
export type { ButtonProps };
