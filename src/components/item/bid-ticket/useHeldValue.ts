import { useState } from "react";

export function useHeldValue<T>(value: T, holdKey: number | null): T {
  const [held, setHeld] = useState({ key: holdKey, value });
  if (held.key !== holdKey) {
    setHeld({ key: holdKey, value });
    return value;
  }
  return holdKey === null ? value : held.value;
}
