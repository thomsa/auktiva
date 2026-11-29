import { useSyncExternalStore } from "react";
import type { Season } from "@/lib/season";

/*
 * The inline script from src/lib/season.ts sets `data-season` on <html>
 * before first paint. Components read it here instead of resolving the date
 * again, so the override and the date always agree.
 *
 * The server snapshot is `null`, so the server render and the hydration
 * render contain no decoration; React then re-renders with the client value.
 * Decorations therefore mount only after hydration and never cause a
 * hydration mismatch. Seasonal colours and padding do not wait for this:
 * they are CSS on html[data-season="christmas"].
 */

function readSeason(): Season | null {
  return document.documentElement.getAttribute("data-season") === "christmas"
    ? "christmas"
    : null;
}

function subscribeSeason(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-season"],
  });
  return () => observer.disconnect();
}

/** The active season, or `null` outside it, on the server and in hydration. */
export function useSeason(): Season | null {
  return useSyncExternalStore(subscribeSeason, readSeason, () => null);
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/** Whether reduced motion is requested; `true` until hydrated. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => true,
  );
}
