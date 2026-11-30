import test from "node:test";
import assert from "node:assert/strict";
import {
  formatTvCountdown,
  TV_COUNTDOWN_FAST_TICK_MS,
  TV_COUNTDOWN_SLOW_TICK_MS,
  tvCountdownTickMs,
} from "./tv-countdown";

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

test("shows days, hours and minutes when a day or more is left", () => {
  assert.deepEqual(formatTvCountdown(2 * DAY + 3 * HOUR + 14 * MINUTE), {
    format: "days",
    days: 2,
    hours: 3,
    minutes: 14,
    seconds: "00",
  });
});

test("shows hours and minutes when under a day is left", () => {
  const countdown = formatTvCountdown(5 * HOUR + 7 * MINUTE + 30 * SECOND);
  assert.equal(countdown.format, "hours");
  assert.equal(countdown.hours, 5);
  assert.equal(countdown.minutes, 7);
});

test("shows minutes and padded seconds in the last hour", () => {
  const countdown = formatTvCountdown(12 * MINUTE + 4 * SECOND);
  assert.equal(countdown.format, "minutes");
  assert.equal(countdown.minutes, 12);
  assert.equal(countdown.seconds, "04");
});

test("keeps the minutes form in the last minute", () => {
  const countdown = formatTvCountdown(9 * SECOND);
  assert.equal(countdown.format, "minutes");
  assert.equal(countdown.minutes, 0);
  assert.equal(countdown.seconds, "09");
});

test("never counts below zero", () => {
  const countdown = formatTvCountdown(-5 * SECOND);
  assert.equal(countdown.minutes, 0);
  assert.equal(countdown.seconds, "00");
});

test("ticks every second in the last hour and every 15 s before", () => {
  assert.equal(tvCountdownTickMs(59 * MINUTE), TV_COUNTDOWN_FAST_TICK_MS);
  assert.equal(tvCountdownTickMs(2 * HOUR), TV_COUNTDOWN_SLOW_TICK_MS);
});
