"use client";

import { useCallback } from "react";
import { CATEGORY_BY_ID, cardGradient } from "@/lib/categories";
import { themedCategory } from "@/lib/levels";
import type { CategoryId, QuestCategoryId } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { useHeroLaunch } from "./useHeroLaunch";

/**
 * Screen-flow rules (see docs/screen_flow.md):
 *   lobby -> [gacha for card 01] -> timeframe -> aiLoading -> suggestions -> report
 */
export function useQuestFlow() {
  const heroLaunch = useHeroLaunch();

  const proceedFromLobby = useCallback(() => {
    useAppStore.getState().navigate("timeframe");
  }, []);

  /** Starts the flow for a category. Card 01 opens the gacha; the rest launch with a Hero transition. */
  const begin = useCallback(
    (category: CategoryId, sourceElement?: Element | null) => {
      const { openModal, selectCategory, cardTheme, session, navigate } = useAppStore.getState();
      // Visitors can look around the lobby; starting a quest needs an account (or a guest nickname).
      if (!session) {
        navigate("login");
        return;
      }
      if (category === "aiChoice") {
        openModal("gacha");
        return;
      }
      selectCategory(category as QuestCategoryId);
      heroLaunch(sourceElement ?? null, cardGradient(themedCategory(CATEGORY_BY_ID[category], cardTheme)), 28, proceedFromLobby);
    },
    [heroLaunch, proceedFromLobby],
  );

  return { begin, proceedFromLobby };
}
