/**
 * Runs `worker` for every item with at most `limit` calls in flight, starting
 * the next item as soon as one finishes.
 *
 * Never rejects: a worker that rejects or throws is recorded in its slot of
 * the result and the other items still run. Results keep the input order.
 *
 * @param items - The inputs, each passed to `worker` once
 * @param limit - The most calls running at the same time (a positive integer)
 * @param worker - Starts the work for one item
 */
export async function runWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("Concurrency limit must be a positive integer");
  }

  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;

  async function lane(): Promise<void> {
    while (next < items.length) {
      const index = next++;
      try {
        results[index] = {
          status: "fulfilled",
          value: await worker(items[index], index),
        };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => lane()),
  );
  return results;
}
