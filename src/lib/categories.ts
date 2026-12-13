import type { CategoryId, QuestCategoryId } from "./types";

export interface CategoryDef {
  id: CategoryId;
  /** Display number printed on the card, "01".."07". */
  number: string;
  from: string;
  to: string;
}

/** The 7 wallet cards, in their default order (01 -> 07). Gradients follow the Design Bible. */
export const CATEGORIES: CategoryDef[] = [
  { id: "aiChoice", number: "01", from: "#FFD0B0", to: "#FFAFA8" },
  { id: "hobby", number: "02", from: "#C4F0E6", to: "#93DACF" },
  { id: "friends", number: "03", from: "#FFC9DC", to: "#FFD6C2" },
  { id: "movie", number: "04", from: "#DCD2FC", to: "#B9BEF6" },
  { id: "domestic", number: "05", from: "#C6E1FC", to: "#9EC6F0" },
  { id: "overseas", number: "06", from: "#FFE9A8", to: "#FFCB8A" },
  { id: "cafe", number: "07", from: "#EDD4BC", to: "#D2AE95" },
];

export const CATEGORY_BY_ID = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category]),
) as Record<CategoryId, CategoryDef>;

export const DEFAULT_ORDER: CategoryId[] = CATEGORIES.map((category) => category.id);

export const QUEST_CATEGORY_IDS: QuestCategoryId[] = DEFAULT_ORDER.filter(
  (id): id is QuestCategoryId => id !== "aiChoice",
);

export function cardGradient(category: CategoryDef): string {
  return `linear-gradient(135deg, ${category.from} 0%, ${category.to} 100%)`;
}
