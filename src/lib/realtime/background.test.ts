import test, { before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { setImmediate as nextTurn } from "node:timers/promises";
import { logger } from "../logger";

/**
 * runInBackground: hands the work to Vercel's waitUntil when a request
 * context exists, still runs it without one (self-hosted Node, tests), and
 * never lets a failure reach the caller or become an unhandled rejection.
 */

const REQUEST_CONTEXT = Symbol.for("@vercel/request-context");
const globals = globalThis as Record<symbol, unknown>;

let runInBackground: typeof import("./background").runInBackground;
const errorLogs: unknown[][] = [];
const unhandled: unknown[] = [];
const onUnhandled = (reason: unknown) => unhandled.push(reason);

before(async () => {
  const realChild = logger.child.bind(logger);
  const child = logger.child;
  // The module's logger is created on import; silence and record its errors.
  logger.child = ((...args: Parameters<typeof child>) => {
    const created = realChild(...args);
    created.error = ((...logArgs: unknown[]) => {
      errorLogs.push(logArgs);
    }) as typeof created.error;
    return created;
  }) as typeof child;
  const background = await import("./background");
  runInBackground = background.runInBackground;
  logger.child = child;
  process.on("unhandledRejection", onUnhandled);
});

after(() => {
  process.off("unhandledRejection", onUnhandled);
});

afterEach(() => {
  delete globals[REQUEST_CONTEXT];
  unhandled.length = 0;
  errorLogs.length = 0;
});

function installRequestContext() {
  const handed: Promise<unknown>[] = [];
  globals[REQUEST_CONTEXT] = {
    get: () => ({
      waitUntil: (promise: Promise<unknown>) => {
        handed.push(promise);
      },
    }),
  };
  return handed;
}

test("without a Vercel request context the work still runs", async () => {
  let ran = false;
  runInBackground(async () => {
    await nextTurn();
    ran = true;
  }, "test");
  assert.equal(ran, false, "the caller is not delayed by the work");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(ran, true);
});

test("hands the work to waitUntil when a request context exists", async () => {
  const handed = installRequestContext();
  let ran = false;
  runInBackground(
    new Promise<void>((resolve) =>
      setTimeout(() => {
        ran = true;
        resolve();
      }, 5),
    ),
    "test",
  );
  assert.equal(handed.length, 1);
  await handed[0];
  assert.equal(ran, true, "the handed promise settles after the work");
});

test("a rejected task is swallowed and the handed promise resolves", async () => {
  const handed = installRequestContext();
  assert.doesNotThrow(() =>
    runInBackground(Promise.reject(new Error("provider down")), "test"),
  );
  assert.equal(handed.length, 1);
  assert.equal(await handed[0], undefined);
  await nextTurn();
  assert.deepEqual(unhandled, []);
  assert.equal(errorLogs.length, 1);
  assert.deepEqual(errorLogs[0][0], { task: "test", error: "provider down" });
});

test("a task that throws before returning a promise is swallowed", async () => {
  const handed = installRequestContext();
  assert.doesNotThrow(() =>
    runInBackground(() => {
      throw new Error("bad payload");
    }, "test"),
  );
  assert.equal(await handed[0], undefined);
  await nextTurn();
  assert.deepEqual(unhandled, []);
});

test("a rejection without a request context is not unhandled", async () => {
  runInBackground(async () => {
    throw new Error("provider down");
  }, "test");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(unhandled, []);
});

test("a failing waitUntil does not fail the caller", async () => {
  globals[REQUEST_CONTEXT] = {
    get: () => ({
      waitUntil: () => {
        throw new Error("context gone");
      },
    }),
  };
  let ran = false;
  assert.doesNotThrow(() =>
    runInBackground(async () => {
      ran = true;
    }, "test"),
  );
  await nextTurn();
  assert.equal(ran, true);
});
