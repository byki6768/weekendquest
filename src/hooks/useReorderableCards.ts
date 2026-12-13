"use client";

import { useCallback, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { CategoryId } from "@/lib/types";

/**
 * Shared reorder logic for all 3 layouts.
 * `order` is the live order while dragging; `commit()` persists it (and counts toward the Neat Freak badge).
 */
export function useReorderableCards() {
  const storedOrder = useAppStore((state) => state.cardOrder);
  const commitOrder = useAppStore((state) => state.commitOrder);
  const resetOrder = useAppStore((state) => state.resetOrder);
  const [order, setOrder] = useState<CategoryId[]>(storedOrder);
  const [syncedFrom, setSyncedFrom] = useState(storedOrder);

  // Keep the live order in sync whenever the stored order changes (e.g. Reset Order, hydration).
  if (syncedFrom !== storedOrder) {
    setSyncedFrom(storedOrder);
    setOrder(storedOrder);
  }

  const commit = useCallback(
    (next?: CategoryId[]) => {
      commitOrder(next ?? order);
    },
    [commitOrder, order],
  );

  return { order, setOrder, commit, reset: resetOrder };
}
