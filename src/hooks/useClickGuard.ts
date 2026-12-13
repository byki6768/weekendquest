"use client";

import { useCallback, useRef } from "react";

const SETTLE_MS = 250;

/**
 * Separates a drag from a tap. Call `markDragStart` / `markDragEnd` from the drag library callbacks and check
 * `wasDragging()` inside the click handler so releasing a dragged card never starts a quest.
 */
export function useClickGuard() {
  const dragging = useRef(false);
  const endedAt = useRef(0);

  const markDragStart = useCallback(() => {
    dragging.current = true;
  }, []);

  const markDragEnd = useCallback(() => {
    dragging.current = false;
    endedAt.current = Date.now();
  }, []);

  const wasDragging = useCallback(() => dragging.current || Date.now() - endedAt.current < SETTLE_MS, []);

  return { markDragStart, markDragEnd, wasDragging };
}
