export type TornLinePoint = readonly [x: number, y: number];
export type TornLine = readonly TornLinePoint[];

const MIN_STEP = 2;
const STEP_RANGE = 3.5;
const MIN_Y = 1;
const Y_RANGE = 7;
const FIRST_Y = 4;

export function createTornLine(random: () => number = Math.random): TornLine {
  const points: TornLinePoint[] = [[0, FIRST_Y]];
  let x = 0;
  while (x < 100) {
    x = Math.min(100, x + MIN_STEP + random() * STEP_RANGE);
    points.push([x, MIN_Y + random() * Y_RANGE]);
  }
  return points;
}

export function stubClipPath(line: TornLine): string {
  const edge = line
    .map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}px`)
    .join(",");
  return `polygon(0% 100%,${edge},100% 100%)`;
}

export function ticketClipPath(
  line: TornLine,
  cutY: number,
  padX: number,
): string {
  const first = line[0];
  const last = line[line.length - 1];
  const edge = [...line]
    .reverse()
    .map(
      ([x, y]) =>
        `calc(${padX}px + (100% - ${2 * padX}px) * ${(x / 100).toFixed(3)}) ${(cutY + y).toFixed(1)}px`,
    )
    .join(",");
  return `polygon(0 0,100% 0,100% ${(cutY + last[1]).toFixed(1)}px,${edge},0 ${(cutY + first[1]).toFixed(1)}px)`;
}

export function formatBidSerial(count: number): string {
  return String(count + 1).padStart(3, "0");
}
