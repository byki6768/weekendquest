"use client";

import { useSyncExternalStore } from "react";
import { useAppStore } from "@/store/useAppStore";

function subscribe(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerSnapshot() {
  return false;
}

/** Resolves the user's motion preference (system / full / reduced) into a single boolean. */
export function useMotionPreference() {
  const pref = useAppStore((state) => state.motionPref);
  const systemReduced = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const reduced = pref === "reduced" ? true : pref === "full" ? false : systemReduced;
  return { reduced, pref };
}
