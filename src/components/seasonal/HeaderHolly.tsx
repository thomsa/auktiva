import { useSeason } from "./useSeason";

/**
 * Two holly leaves and three berries on a 64 by 40 box, ported from the
 * `holly` symbol in prototypes/bid-sheet/assets/icons/sprite.svg.
 */
export function HollyArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 40"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#2f6b4f"
        d="M31 22 25 18l-1 3-4-1 1 4-4 1 3 3-5 2 5 2-2 3 4 0 0 4 4-2 2 3 2-3 3 0-1-4 4-1-3-2 3-3-4-1 1-3-3 1z"
        transform="rotate(-30 26 26)"
      />
      <path
        fill="#3f8662"
        d="M33 22 39 18l1 3 4-1-1 4 4 1-3 3 5 2-5 2 2 3-4 0 0 4-4-2-2 3-2-3-3 0 1-4-4-1 3-2-3-3 4-1-1-3 3 1z"
        transform="rotate(32 38 26)"
      />
      <circle cx="29" cy="17" r="4" fill="#b3243b" />
      <circle cx="36" cy="16" r="4" fill="#c8303f" />
      <circle cx="32.5" cy="11" r="4" fill="#a51d36" />
      <circle cx="31.4" cy="9.8" r="1.1" fill="#fff" opacity=".6" />
      <circle cx="27.8" cy="15.8" r="1.1" fill="#fff" opacity=".6" />
    </svg>
  );
}

/**
 * Holly on the edge of a header sheet. `HeaderSheet` mounts it as its first
 * child; the sheet is `relative` and never clips its overflow.
 */
export function HeaderHolly() {
  const season = useSeason();
  if (!season) return null;

  return (
    <div className="season-holly" aria-hidden="true">
      <HollyArt />
    </div>
  );
}
