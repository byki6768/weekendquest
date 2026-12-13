"use client";

import { useMemo } from "react";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { useQuestFlow } from "./useQuestFlow";
import { useReorderableCards } from "./useReorderableCards";

/** Everything a lobby layout needs: ordered card definitions, reorder handlers and the start action. */
export function useLobbyCards() {
  const { order, setOrder, commit, reset } = useReorderableCards();
  const { begin } = useQuestFlow();
  const cards = useMemo(() => order.map((id) => CATEGORY_BY_ID[id]), [order]);
  return { order, cards, setOrder, commit, reset, begin };
}
