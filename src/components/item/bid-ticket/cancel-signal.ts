export interface CancelSignal {
  cancelled: Promise<void>;
  cancel: () => void;
}

export function createCancelSignal(): CancelSignal {
  let cancel = () => {};
  const cancelled = new Promise<void>((resolve) => {
    cancel = resolve;
  });
  return { cancelled, cancel };
}

export async function settleUnlessCancelled(
  work: ReadonlyArray<PromiseLike<unknown>>,
  signal: CancelSignal,
): Promise<void> {
  await Promise.race([Promise.all(work), signal.cancelled]);
}
