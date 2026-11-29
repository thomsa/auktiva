import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSeason } from "./useSeason";

const HEIGHT = 64;
const WIRE_TOP = 5;
const BULB_COLOURS = [
  "var(--season-bulb-1)",
  "var(--season-bulb-2)",
  "var(--season-bulb-3)",
  "var(--season-bulb-4)",
  "var(--season-bulb-5)",
];

/** Deterministic pseudo-random, so the string looks hand-hung, not shuffled. */
function rnd(i: number) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

interface Bulb {
  x: number;
  y: number;
  /** Tilt in degrees, following the wire's slope. */
  hang: number;
  colour: string;
  /** Twinkle duration and phase, in seconds. */
  duration: number;
  delay: number;
}

/**
 * A string of lights draped in swags across `width` pixels. Every bulb
 * hangs from the wire: its socket is clamped on the curve at the hang point
 * and the bulb tilts with the wire's slope. Ported from
 * prototypes/bid-sheet/assets/js/christmas.js.
 */
export function garlandLayout(width: number): { wire: string; bulbs: Bulb[] } {
  const seg = width < 700 ? 116 : 156;
  const sag = width < 700 ? 14 : 18;
  const top = WIRE_TOP;
  const swags = Math.ceil(width / seg) + 1;
  let wire = `M0 ${top}`;
  const bulbs: Bulb[] = [];
  let k = 0;

  for (let s = 0; s < swags; s++) {
    const x0 = s * seg;
    const x1 = x0 + seg;
    const cx = x0 + seg / 2;
    const cy = top + sag * 2;
    wire += ` Q${cx} ${cy} ${x1} ${top}`;

    for (const t of [0.2, 0.5, 0.8]) {
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const y = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * cy + t * t * top;
      const tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
      const ty = 2 * (1 - t) * (cy - top) + 2 * t * (top - cy);
      const slope = (Math.atan2(ty, tx) * 180) / Math.PI;
      bulbs.push({
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        hang: Number((slope * 0.55 + (rnd(k) - 0.5) * 8).toFixed(1)),
        colour: BULB_COLOURS[k % BULB_COLOURS.length],
        duration: Number((2.4 + rnd(k + 7) * 2).toFixed(2)),
        delay: Number((rnd(k + 3) * 3).toFixed(2)),
      });
      k++;
    }
  }

  return { wire, bulbs };
}

interface SeasonGarlandProps {
  /**
   * `bleed`: inside the 1280px page wrap, but spanning the whole window.
   * `landing`: under the landing page's fixed 72px navbar.
   * Default: spans its positioned container (the item page's `<main>`).
   */
  placement?: "bleed" | "landing";
}

/**
 * Fairy lights hanging under the top bar. Mount it as the first child of a
 * page's `relative` scroll container, so it scrolls away with the content.
 */
export function SeasonGarland({ placement }: SeasonGarlandProps) {
  const season = useSeason();
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!season || !node) return;
    const measure = () => setWidth(Math.round(node.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [season]);

  if (!season) return null;

  const { wire, bulbs } = garlandLayout(width);
  const modifier = placement ? ` season-garland--${placement}` : "";

  return (
    <div ref={ref} className={`season-garland${modifier}`} aria-hidden="true">
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          focusable="false"
        >
          {bulbs.map((bulb, i) => (
            <g
              key={i}
              transform={`translate(${bulb.x} ${bulb.y}) rotate(${bulb.hang})`}
            >
              <path
                className="glass"
                style={
                  {
                    "--c": bulb.colour,
                    "--d": `${bulb.duration}s`,
                    "--delay": `-${bulb.delay}s`,
                  } as CSSProperties
                }
                d="M-3.3 6.5C-6.6 10.5-6.8 17.5 0 23.5 6.8 17.5 6.6 10.5 3.3 6.5Z"
              />
              <ellipse
                className="shine"
                cx="-1.9"
                cy="11.5"
                rx="1.2"
                ry="2.7"
              />
              <rect
                className="sock"
                x="-3.4"
                y="-1.2"
                width="6.8"
                height="8.2"
                rx="1.3"
              />
              <path className="ridge" d="M-3.4 2.3H3.4M-3.4 4.6H3.4" />
            </g>
          ))}
          <path className="wire" d={wire} />
          <path className="wire twist" d={wire} />
          {bulbs.map((bulb, i) => (
            <circle key={i} className="clip" cx={bulb.x} cy={bulb.y} r="1.6" />
          ))}
        </svg>
      )}
    </div>
  );
}
