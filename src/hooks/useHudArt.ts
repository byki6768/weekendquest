"use client";

import { useState } from "react";
import { getForcedArtIndex, getSessionSeed } from "@/components/common/HudArt";
import { isArtUnlocked, unlockedArtIndices } from "@/lib/levels";
import { levelFromXp } from "@/lib/xp";
import { useAppStore } from "@/store/useAppStore";

/**
 * Which HUD illustration to show: `?art=N` (review) > the one the user pinned > a random one from the scenes
 * unlocked at the current level (picked once per app start, so it only changes on the next start).
 */
export function useHudArt(): number {
  const level = useAppStore((state) => levelFromXp(state.xp));
  const pinned = useAppStore((state) => state.hudArt);
  const [seed] = useState(getSessionSeed);
  const [forced] = useState(getForcedArtIndex);

  if (forced !== null) return forced;
  if (pinned !== null && isArtUnlocked(pinned, level)) return pinned;
  const pool = unlockedArtIndices(level);
  return pool[Math.floor(seed * pool.length) % pool.length];
}
