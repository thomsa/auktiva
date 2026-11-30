import { getCountdownParts } from "@/lib/auction-overview";

export const TV_COUNTDOWN_FAST_TICK_MS = 1_000;
export const TV_COUNTDOWN_SLOW_TICK_MS = 15_000;
const LAST_HOUR_MS = 3_600_000;

export type TvCountdownFormat = "days" | "hours" | "minutes";

export interface TvCountdown {
  format: TvCountdownFormat;
  days: number;
  hours: number;
  minutes: number;
  seconds: string;
}

export function formatTvCountdown(msLeft: number): TvCountdown {
  const parts = getCountdownParts(msLeft);
  const format: TvCountdownFormat =
    parts.format === "days" || parts.format === "hours"
      ? parts.format
      : "minutes";
  return {
    format,
    days: parts.days,
    hours: parts.hours,
    minutes: parts.minutes,
    seconds: String(parts.seconds).padStart(2, "0"),
  };
}

export function tvCountdownTickMs(msLeft: number): number {
  return msLeft <= LAST_HOUR_MS
    ? TV_COUNTDOWN_FAST_TICK_MS
    : TV_COUNTDOWN_SLOW_TICK_MS;
}
