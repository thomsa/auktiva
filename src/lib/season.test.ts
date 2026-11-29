import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { resolveSeason, seasonScript, SEASON_OVERRIDE_KEY } from "@/lib/season";

// Local dates (month is 1-based here), because the window follows the
// visitor's local calendar day.
const localDate = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day, 12, 0, 0);

test("19 November is outside the window", () => {
  assert.equal(resolveSeason(localDate(2026, 11, 19), null), null);
});

test("20 November is the first day (First day)", () => {
  assert.equal(resolveSeason(localDate(2026, 11, 20), null), "christmas");
});

test("the first and last minutes of the window count", () => {
  assert.equal(
    resolveSeason(new Date(2026, 10, 20, 0, 0, 0), null),
    "christmas",
  );
  assert.equal(
    resolveSeason(new Date(2027, 0, 6, 23, 59, 59), null),
    "christmas",
  );
});

test("31 December is in the window (Window spans the new year)", () => {
  assert.equal(resolveSeason(localDate(2026, 12, 31), null), "christmas");
});

test("6 January is the last day (Window spans the new year)", () => {
  assert.equal(resolveSeason(localDate(2027, 1, 6), null), "christmas");
});

test("7 January is outside the window (Day after the window)", () => {
  assert.equal(resolveSeason(localDate(2027, 1, 7), null), null);
});

test("override on forces the layer on 15 June (Forced on in summer)", () => {
  assert.equal(resolveSeason(localDate(2026, 6, 15), "on"), "christmas");
});

test("override off forces the layer off on 10 December (Forced off in December)", () => {
  assert.equal(resolveSeason(localDate(2026, 12, 10), "off"), null);
});

test("an unknown override value falls back to the date", () => {
  for (const value of ["auto", "ON", "true", "", undefined]) {
    assert.equal(
      resolveSeason(localDate(2026, 12, 10), value),
      "christmas",
      `override ${JSON.stringify(value)} on 10 December`,
    );
    assert.equal(
      resolveSeason(localDate(2026, 6, 15), value),
      null,
      `override ${JSON.stringify(value)} on 15 June`,
    );
  }
});

// The inline script runs in the browser before React. Run it against a
// stub document with a fixed clock to prove the serialised helper works.
function runSeasonScript(options: {
  now: Date;
  stored?: string | null;
  storageThrows?: boolean;
}) {
  const attributes = new Map<string, string>();
  const RealDate = Date;
  class FixedDate extends RealDate {
    constructor(...args: [] | ConstructorParameters<typeof Date>) {
      if (args.length === 0) {
        super(options.now.getTime());
      } else {
        super(...(args as ConstructorParameters<typeof Date>));
      }
    }
  }
  const context = {
    Date: FixedDate,
    window: {
      localStorage: {
        getItem(key: string) {
          if (options.storageThrows) throw new Error("blocked");
          return key === SEASON_OVERRIDE_KEY ? (options.stored ?? null) : null;
        },
      },
    },
    document: {
      documentElement: {
        setAttribute(name: string, value: string) {
          attributes.set(name, value);
        },
      },
    },
  };
  vm.runInNewContext(seasonScript, context);
  return attributes.get("data-season") ?? null;
}

test("the inline script sets data-season inside the window", () => {
  assert.equal(runSeasonScript({ now: localDate(2026, 11, 29) }), "christmas");
});

test("the inline script leaves data-season unset outside the window", () => {
  assert.equal(runSeasonScript({ now: localDate(2026, 6, 15) }), null);
});

test("the inline script reads the auktiva-season override", () => {
  assert.equal(
    runSeasonScript({ now: localDate(2026, 6, 15), stored: "on" }),
    "christmas",
  );
  assert.equal(
    runSeasonScript({ now: localDate(2026, 12, 10), stored: "off" }),
    null,
  );
});

test("the inline script survives blocked storage and uses the date", () => {
  assert.equal(
    runSeasonScript({ now: localDate(2026, 12, 10), storageThrows: true }),
    "christmas",
  );
});
