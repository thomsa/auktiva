import type { CSSProperties } from "react";
import { usePrefersReducedMotion, useSeason } from "./useSeason";

const FLAKE_COUNT = 16;

/** Deterministic pseudo-random, so the flakes do not reshuffle on render. */
function rnd(i: number) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const flakes = Array.from({ length: FLAKE_COUNT }, (_, i) => ({
  left: `${(rnd(i + 20) * 100).toFixed(1)}%`,
  "--t": `${(12 + rnd(i + 40) * 10).toFixed(1)}s`,
  "--delay": `-${(rnd(i + 60) * 20).toFixed(1)}s`,
  "--s": `${(12 + rnd(i + 80) * 14).toFixed(0)}px`,
  "--dx": `${((rnd(i + 90) - 0.5) * 120).toFixed(0)}px`,
})) as CSSProperties[];

/**
 * Paper snowflakes drifting down the landing hero. Mount it inside the
 * hero's `relative` section. It is not rendered under reduced motion.
 */
export function PaperSnow() {
  const season = useSeason();
  const reducedMotion = usePrefersReducedMotion();
  if (!season || reducedMotion) return null;

  return (
    <div className="season-snow" aria-hidden="true">
      {flakes.map((style, i) => (
        <i key={i} style={style}>
          <svg viewBox="0 0 24 24" focusable="false">
            <g
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.6"
            >
              <path d="m10 4l2 1l2-1" />
              <path d="M12 2v6.5l3 1.72m2.928-3.952l.134 2.232l1.866 1.232" />
              <path d="m20.66 7l-5.629 3.25l.01 3.458m4.887.56L18.062 15.5l-.134 2.232" />
              <path d="m20.66 17l-5.629-3.25l-2.99 1.738M14 20l-2-1l-2 1" />
              <path d="M12 22v-6.5l-3-1.72m-2.928 3.952L5.938 15.5l-1.866-1.232" />
              <path d="m3.34 17l5.629-3.25l-.01-3.458m-4.887-.56L5.938 8.5l.134-2.232" />
              <path d="m3.34 7l5.629 3.25l2.99-1.738" />
            </g>
          </svg>
        </i>
      ))}
    </div>
  );
}
