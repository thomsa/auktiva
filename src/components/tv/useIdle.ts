import { useEffect, useState } from "react";

const WAKE_EVENTS = ["mousemove", "keydown", "pointerdown"] as const;
const LISTENER_OPTIONS = { capture: true, passive: true } as const;

function createPointerTracker() {
  let lastX: number | null = null;
  let lastY: number | null = null;
  return (event: Event): boolean => {
    if (!(event instanceof MouseEvent) || event.type !== "mousemove") {
      return true;
    }
    const moved = event.screenX !== lastX || event.screenY !== lastY;
    lastX = event.screenX;
    lastY = event.screenY;
    return moved;
  };
}

export function useIdle(timeoutMs: number): boolean {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    const isRealInput = createPointerTracker();
    const goIdle = () => setIdle(true);
    let timer = window.setTimeout(goIdle, timeoutMs);

    const wake = (event: Event) => {
      if (!isRealInput(event)) return;
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(goIdle, timeoutMs);
    };

    for (const type of WAKE_EVENTS) {
      window.addEventListener(type, wake, LISTENER_OPTIONS);
    }
    return () => {
      window.clearTimeout(timer);
      for (const type of WAKE_EVENTS) {
        window.removeEventListener(type, wake, LISTENER_OPTIONS);
      }
    };
  }, [timeoutMs]);

  return idle;
}
