"use client";

import { useAppStore } from "@/store/useAppStore";

/** The quest currently shown in the report (from the latest suggestions or the Saved Pocket). */
export function useActiveQuest() {
  return useAppStore(
    (state) =>
      state.quests.find((quest) => quest.id === state.activeQuestId) ??
      state.savedQuests.find((quest) => quest.id === state.activeQuestId) ??
      null,
  );
}
