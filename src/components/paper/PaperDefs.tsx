import { useSeason } from "@/components/seasonal/useSeason";

const KRAFT_FIBRE_MATRIX =
  "0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0 0.08  0 0 0 0.8 -0.18";

function KraftFibres({ seed, source }: { seed: number; source: string }) {
  return (
    <>
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.9 0.09"
        numOctaves={3}
        seed={seed}
        result="noise"
      />
      <feColorMatrix
        in="noise"
        type="matrix"
        values={KRAFT_FIBRE_MATRIX}
        result="fibres"
      />
      <feComposite
        in="fibres"
        in2={source}
        operator="in"
        result="fibresInside"
      />
      <feMerge>
        <feMergeNode in={source} />
        <feMergeNode in="fibresInside" />
      </feMerge>
    </>
  );
}

export function PaperDefs() {
  const season = useSeason();
  if (season !== "christmas") {
    return null;
  }

  return (
    <svg
      className="paper-defs"
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="xk-fibre" x="-5%" y="-5%" width="110%" height="110%">
          <KraftFibres seed={4} source="SourceGraphic" />
        </filter>
        <filter id="xk-deckle" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            type="turbulence"
            baseFrequency="0.55"
            numOctaves={2}
            seed={9}
            result="tear"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="tear"
            scale={4}
            xChannelSelector="R"
            yChannelSelector="G"
            result="deckled"
          />
          <KraftFibres seed={7} source="deckled" />
        </filter>
      </defs>
    </svg>
  );
}
