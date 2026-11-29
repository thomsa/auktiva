import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/components/seasonal/useSeason";
import type { LadderBid } from "@/lib/ladder-bid";

export const LADDER_STRIKE_MS = 380;
export const LADDER_WRITE_MS = 500;

interface SeenLines {
  idsKey: string;
  currentId: string | null;
  lines: readonly LadderBid[];
}

interface LadderMotion {
  phase: "striking" | "writing";
  previousLines: readonly LadderBid[] | null;
  strikingId: string | null;
  writingId: string;
}

export interface LadderWrite {
  lines: readonly LadderBid[];
  strikingId: string | null;
  writingId: string | null;
}

function idsKeyOf(lines: readonly LadderBid[]) {
  return lines.map((line) => line.id).join(" ");
}

function motionForNewCurrent(seen: SeenLines, currentId: string): LadderMotion {
  if (seen.currentId === null) {
    return {
      phase: "writing",
      previousLines: null,
      strikingId: null,
      writingId: currentId,
    };
  }
  return {
    phase: "striking",
    previousLines: seen.lines,
    strikingId: seen.currentId,
    writingId: currentId,
  };
}

function isNewCurrent(seen: SeenLines, currentId: string | null) {
  return (
    currentId !== null &&
    currentId !== seen.currentId &&
    !seen.lines.some((line) => line.id === currentId)
  );
}

function nextMotion(motion: LadderMotion | null): LadderMotion | null {
  if (motion?.phase === "striking") {
    return { ...motion, phase: "writing", previousLines: null };
  }
  return null;
}

export function useLadderWrite(newestFirst: readonly LadderBid[]): LadderWrite {
  const reducedMotion = usePrefersReducedMotion();
  const idsKey = idsKeyOf(newestFirst);
  const currentId = newestFirst[0]?.id ?? null;
  const [seen, setSeen] = useState<SeenLines>({
    idsKey,
    currentId,
    lines: newestFirst,
  });
  const [motion, setMotion] = useState<LadderMotion | null>(null);

  if (seen.idsKey !== idsKey) {
    setSeen({ idsKey, currentId, lines: newestFirst });
    if (!reducedMotion && currentId !== null && isNewCurrent(seen, currentId)) {
      setMotion(motionForNewCurrent(seen, currentId));
    } else {
      setMotion(null);
    }
  }

  useEffect(() => {
    if (!motion) {
      return;
    }
    const delay =
      motion.phase === "striking" ? LADDER_STRIKE_MS : LADDER_WRITE_MS;
    const timer = window.setTimeout(() => setMotion(nextMotion), delay);
    return () => window.clearTimeout(timer);
  }, [motion]);

  if (!motion || reducedMotion) {
    return { lines: newestFirst, strikingId: null, writingId: null };
  }

  if (motion.phase === "striking" && motion.previousLines) {
    return {
      lines: motion.previousLines,
      strikingId: motion.strikingId,
      writingId: null,
    };
  }

  return { lines: newestFirst, strikingId: null, writingId: motion.writingId };
}
