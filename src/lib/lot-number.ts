export interface LotNumberCandidate {
  id: string;
  isPublished: boolean;
  announcedAt: Date | string | null;
  createdAt: Date | string;
}

function publicationTime(candidate: LotNumberCandidate): number {
  return new Date(candidate.announcedAt ?? candidate.createdAt).getTime();
}

export function compareLotOrder(
  a: LotNumberCandidate,
  b: LotNumberCandidate,
): number {
  const byTime = publicationTime(a) - publicationTime(b);
  if (byTime !== 0) {
    return byTime;
  }
  if (a.id === b.id) {
    return 0;
  }
  return a.id < b.id ? -1 : 1;
}

export function assignLotNumbers(
  items: readonly LotNumberCandidate[],
): Map<string, number | null> {
  const lotNumbers = new Map<string, number | null>();
  const published = items.filter((item) => item.isPublished);

  [...published].sort(compareLotOrder).forEach((item, position) => {
    lotNumbers.set(item.id, position + 1);
  });

  for (const item of items) {
    if (!item.isPublished) {
      lotNumbers.set(item.id, null);
    }
  }

  return lotNumbers;
}

export function formatLotNumber(lotNumber: number): string {
  return String(lotNumber).padStart(2, "0");
}
