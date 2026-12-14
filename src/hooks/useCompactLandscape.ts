"use client";

import { useSyncExternalStore } from "react";

/** A touch device held sideways: wider than tall and shorter than 600px (a phone in landscape). */
const QUERY = "(orientation: landscape) and (max-height: 599px) and (pointer: coarse)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * True only on a phone in landscape. The lobby then lets the whole page (header, cards and the Gacha / Reset
 * buttons) scroll together, because there is not enough height for a fixed header, card area and button bar.
 * Desktop windows (mouse pointer) and portrait phones are never affected. SSR renders `false`.
 */
export function useCompactLandscape(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
