import { useTranslations } from "next-intl";
import { useSeason } from "@/components/seasonal/useSeason";
import { formatLotNumber } from "@/lib/lot-number";
import { joinClasses } from "./join-classes";

type LotMarkerSize = "md" | "lg";

type TagCut = "pinked" | "deckled" | "stub";

interface LotMarkerProps {
  number: number | null;
  size?: LotMarkerSize;
  label?: string;
  index: number;
  className?: string;
}

const TAG_CUTS: readonly TagCut[] = ["pinked", "deckled", "stub"];
const TAG_RIGHT = 96;
const TAG_TOOTH_DEPTH = 3.6;
const TAG_TEXT_LEFT = 35;

function tagCutForIndex(index: number): TagCut {
  return TAG_CUTS[
    ((index % TAG_CUTS.length) + TAG_CUTS.length) % TAG_CUTS.length
  ];
}

function pinkedEdge(): string {
  let teeth = "";
  for (let y = 8; y < 56; y += 4) {
    teeth += ` L${TAG_RIGHT} ${y} L${TAG_RIGHT - TAG_TOOTH_DEPTH} ${y + 2}`;
  }
  return teeth;
}

function tagBodyPath(cut: TagCut): string {
  if (cut === "pinked") {
    return `M30 8 H${TAG_RIGHT - TAG_TOOTH_DEPTH}${pinkedEdge()} L${TAG_RIGHT} 56 H30 L20 46 V18 Z`;
  }
  return `M30 8 H${TAG_RIGHT} V56 H30 L20 46 V18 Z`;
}

function TagStub({ number }: { number: string }) {
  return (
    <>
      <path className="tag-stub" d="M81 8H96V56H81Z" filter="url(#xk-fibre)" />
      <path className="tag-perf" d="M81 11V53" />
      <circle className="tag-notch" cx="81" cy="8" r="2.4" />
      <circle className="tag-notch" cx="81" cy="56" r="2.4" />
      <text
        className="tag-stub-number"
        x="88.5"
        y="32"
        transform="rotate(-90 88.5 32)"
      >
        {number}
      </text>
    </>
  );
}

function KraftTag({
  cut,
  number,
  label,
}: {
  cut: TagCut;
  number: string;
  label: string;
}) {
  const textRight = cut === "stub" ? 78 : 92;
  const textCentre = (TAG_TEXT_LEFT + textRight) / 2;
  const fibre = cut === "deckled" ? "url(#xk-deckle)" : "url(#xk-fibre)";

  return (
    <svg
      className="lot-tag"
      viewBox="0 0 100 64"
      aria-hidden="true"
      focusable="false"
    >
      <path className="tag-twine" d="M29 32C20 24 11 20 0 18" />
      <path className="tag-twine" d="M29 32C21 40 12 45 0 47" />
      <g transform="rotate(-5 58 32)">
        <path className="tag-card" d={tagBodyPath(cut)} filter={fibre} />
        {cut === "stub" && <TagStub number={number} />}
        <rect
          className="tag-frame"
          x={TAG_TEXT_LEFT}
          y="12.5"
          width={textRight - TAG_TEXT_LEFT}
          height="39"
          rx="1.5"
        />
        <rect
          className="tag-frame tag-frame--thin"
          x={TAG_TEXT_LEFT + 2}
          y="14.5"
          width={textRight - TAG_TEXT_LEFT - 4}
          height="35"
          rx="1"
        />
        <text className="tag-label" x={textCentre} y="24.5">
          {label}
        </text>
        <text className="tag-number" x={textCentre} y="45">
          {number}
        </text>
        <circle className="tag-ring" cx="28" cy="32" r="5.6" />
        <circle className="tag-hole" cx="28" cy="32" r="2.7" />
      </g>
    </svg>
  );
}

function MarkerRing() {
  return (
    <svg
      className="lot-ring"
      viewBox="0 0 54 48"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M30 5.5C17 4.6 6.2 11.5 4.6 22.4 3.1 33.2 12.8 43.1 26.6 43.4 40.1 43.7 50.2 35.6 49.6 24.6 49.1 14.2 39.6 6.8 27.4 6.5 21.9 6.4 16.8 7.8 13.2 10.4" />
    </svg>
  );
}

export function LotMarker({
  number,
  size = "md",
  label,
  index,
  className,
}: LotMarkerProps) {
  const t = useTranslations("common.lot");
  const season = useSeason();

  if (number === null) {
    return null;
  }

  const lotNumber = formatLotNumber(number);
  const tagged = season === "christmas";

  return (
    <span
      className={joinClasses(
        "lot",
        `lot--${size}`,
        tagged && "lot--tagged",
        className,
      )}
    >
      <MarkerRing />
      {tagged && (
        <KraftTag
          cut={tagCutForIndex(index)}
          number={lotNumber}
          label={label ?? t("tagLabel")}
        />
      )}
      <b className="lot-number" aria-hidden="true">
        {lotNumber}
      </b>
      <span className="sr-only">{t("label", { number: String(number) })}</span>
    </span>
  );
}
