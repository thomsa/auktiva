import { useSyncExternalStore } from "react";

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function isDocumentVisible() {
  return document.visibilityState === "visible";
}

function isVisibleOnServer() {
  return true;
}

export function useDocumentVisible(): boolean {
  return useSyncExternalStore(
    subscribeToVisibility,
    isDocumentVisible,
    isVisibleOnServer,
  );
}
