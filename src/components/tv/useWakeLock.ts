import { useEffect } from "react";
import { useDocumentVisible } from "./useDocumentVisible";

async function requestScreenWakeLock(): Promise<WakeLockSentinel | null> {
  try {
    return (await navigator.wakeLock?.request("screen")) ?? null;
  } catch {
    return null;
  }
}

export function useWakeLock(): void {
  const visible = useDocumentVisible();

  useEffect(() => {
    if (!visible) return;
    let released = false;
    let sentinel: WakeLockSentinel | null = null;

    void requestScreenWakeLock().then((lock) => {
      if (released) {
        void lock?.release().catch(() => undefined);
        return;
      }
      sentinel = lock;
    });

    return () => {
      released = true;
      void sentinel?.release().catch(() => undefined);
    };
  }, [visible]);
}
