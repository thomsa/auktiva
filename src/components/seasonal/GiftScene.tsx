import { useSeason } from "./useSeason";

/**
 * Wrapped gifts with a fir sprig, below the auction page sidebar. Mount it
 * as the last child of the sidebar column: it sits in the flow after the
 * last card, so it moves no content, and christmas.css hides it under
 * 1024px.
 *
 * Ported from the prototype's gifts scene. The gift tag carries pen strokes
 * instead of the prototype's sample lot number, so the scene adds no text.
 */
export function GiftScene() {
  const season = useSeason();
  if (!season) return null;

  return (
    <div className="season-scene" aria-hidden="true">
      <svg viewBox="0 0 280 150" focusable="false">
        {/* fir sprig behind */}
        <g fill="var(--season-fir)" opacity=".9">
          <path
            d="M30 140 C60 90 100 70 150 60"
            stroke="var(--season-pine)"
            strokeWidth="3"
            fill="none"
          />
          <path d="M60 112l-14-10 18 2zM78 96l-12-14 18 6zM98 84l-8-16 16 10zM118 74l-6-16 14 12zM60 112l2-18 8 14zM80 96l6-16 4 16zM102 82l10-14 0 16z" />
        </g>
        {/* big gift */}
        <g>
          <rect
            x="70"
            y="70"
            width="96"
            height="72"
            rx="3"
            fill="var(--season-cranberry)"
          />
          <rect
            x="62"
            y="58"
            width="112"
            height="18"
            rx="3"
            fill="var(--season-cranberry)"
          />
          <rect
            x="111"
            y="58"
            width="14"
            height="84"
            fill="var(--season-gold)"
          />
          <path
            d="M118 58c-14-20-38-18-30-4 6 10 30 4 30 4zm0 0c14-20 38-18 30-4-6 10-30 4-30 4z"
            fill="none"
            stroke="var(--season-gold)"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        </g>
        {/* small kraft gift */}
        <g>
          <rect
            x="172"
            y="96"
            width="62"
            height="46"
            rx="3"
            fill="var(--season-kraft)"
          />
          <rect
            x="168"
            y="88"
            width="70"
            height="12"
            rx="2"
            fill="var(--season-kraft)"
          />
          <rect
            x="168"
            y="91"
            width="70"
            height="4"
            fill="var(--season-pine)"
          />
          <rect
            x="199"
            y="88"
            width="8"
            height="54"
            fill="var(--season-pine)"
          />
          <circle cx="203" cy="86" r="6" fill="var(--season-pine)" />
        </g>
        {/* gift tag on a string */}
        <g transform="rotate(-10 230 70)">
          <path
            d="M214 60h34v20h-34l-8-10z"
            fill="#fff"
            stroke="var(--season-kraft)"
            strokeWidth="1.5"
          />
          <circle cx="212" cy="70" r="2" fill="var(--season-kraft)" />
          <path
            d="M219 67.5h23M219 73h15"
            stroke="var(--season-cranberry)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M206 70 C190 72 180 84 186 96"
          fill="none"
          stroke="var(--season-cranberry)"
          strokeWidth="1.4"
        />
        <rect x="20" y="141" width="240" height="2" rx="1" fill="var(--rule)" />
      </svg>
    </div>
  );
}
