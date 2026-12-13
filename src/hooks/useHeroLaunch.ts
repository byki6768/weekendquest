"use client";

import { useCallback } from "react";
import { useAppStore } from "@/store/useAppStore";
import { useMotionPreference } from "./useMotionPreference";

/**
 * Hero / Shared Element transition: expands a clone of the clicked element to fill the app stage,
 * swaps the screen underneath (`onCovered`), then fades the overlay away.
 */
export function useHeroLaunch() {
  const setHero = useAppStore((state) => state.setHero);
  const { reduced } = useMotionPreference();

  return useCallback(
    (element: Element | null, background: string, radius: number, onCovered: () => void) => {
      const stage = typeof document !== "undefined" ? document.getElementById("app-stage") : null;
      if (!element || !stage || reduced) {
        onCovered();
        return;
      }
      const a = element.getBoundingClientRect();
      const b = stage.getBoundingClientRect();
      setHero({
        from: { top: a.top, left: a.left, width: a.width, height: a.height },
        to: { top: b.top, left: b.left, width: b.width, height: b.height },
        background,
        radius,
        onCovered,
      });
    },
    [reduced, setHero],
  );
}
