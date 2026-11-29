import { waitUntil } from "@vercel/functions";
import { createLogger } from "../logger";

const logger = createLogger("background");

export type BackgroundTask = Promise<unknown> | (() => Promise<unknown>);

/**
 * Runs work that must not delay or fail the user's request, such as a
 * realtime publish.
 *
 * On Vercel, `waitUntil` keeps the function alive until the work settles, so
 * it is not frozen once the response is sent. Without a Vercel request
 * context (self-hosted Node, Docker, PM2, tests) `waitUntil` does nothing and
 * the work, already started, finishes in the running process.
 *
 * A rejection, or a task that throws before returning its promise, is logged
 * and never reaches the caller or becomes an unhandled rejection.
 *
 * @param task - The started promise, or a function that starts it
 * @param label - Names the work in the failure log
 */
export function runInBackground(task: BackgroundTask, label: string): void {
  let work: Promise<unknown>;
  try {
    work = typeof task === "function" ? task() : task;
  } catch (error) {
    work = Promise.reject(error);
  }

  const settled = Promise.resolve(work).then(
    () => undefined,
    (error: unknown) => {
      logger.error(
        {
          task: label,
          error: error instanceof Error ? error.message : String(error),
        },
        "Background task failed",
      );
    },
  );

  try {
    waitUntil(settled);
  } catch {
    // The work still runs; only the lifetime extension is unavailable.
  }
}
