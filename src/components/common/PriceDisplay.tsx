interface PriceDisplayProps {
  amount: number;
  symbol: string;
  decimals?: number;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
  xl: "text-3xl",
};

/**
 * An amount in the bid ink (the Two Inks Rule), with tabular lining figures
 * so stacked amounts line up in columns (the Tabular Money Rule).
 */
export function PriceDisplay({
  amount,
  symbol,
  decimals = 2,
  size = "md",
  className = "",
}: PriceDisplayProps) {
  return (
    <span
      className={`font-bold text-pen tabular-nums lining-nums whitespace-nowrap ${sizeClasses[size]} ${className}`}
    >
      {symbol}
      {amount.toFixed(decimals)}
    </span>
  );
}
