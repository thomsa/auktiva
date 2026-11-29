import { useCallback, useEffect, useRef } from "react";

export function useCurrentItemGuard(itemId: string) {
  const currentItemId = useRef(itemId);

  useEffect(() => {
    currentItemId.current = itemId;
  }, [itemId]);

  return useCallback(
    (requestItemId: string) => currentItemId.current === requestItemId,
    [],
  );
}
