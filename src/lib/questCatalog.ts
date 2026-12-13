import type { QuestCategoryId } from "./types";

/** Language-neutral facts about each curated quest. Texts live in `src/i18n/quests/*.json`. */
export interface QuestMeta {
  id: string;
  category: QuestCategoryId;
  vibeScore: number;
  /** Energy level (10-100) this quest suits best. */
  idealEnergy: number;
  /** Calm / introvert-friendly quest. */
  quiet: boolean;
  photoQuery: string;
}

export const QUEST_META: QuestMeta[] = [
  { id: "hobby-1", category: "hobby", vibeScore: 88, idealEnergy: 55, quiet: true, photoQuery: "pottery workshop hands clay" },
  { id: "hobby-2", category: "hobby", vibeScore: 86, idealEnergy: 60, quiet: true, photoQuery: "sketching notebook park morning" },
  { id: "hobby-3", category: "hobby", vibeScore: 90, idealEnergy: 40, quiet: true, photoQuery: "baking cookies kitchen" },
  { id: "friends-1", category: "friends", vibeScore: 92, idealEnergy: 70, quiet: false, photoQuery: "brunch friends table cafe" },
  { id: "friends-2", category: "friends", vibeScore: 90, idealEnergy: 80, quiet: false, photoQuery: "friends dinner rooftop sunset" },
  { id: "friends-3", category: "friends", vibeScore: 94, idealEnergy: 85, quiet: false, photoQuery: "street food night market" },
  { id: "movie-1", category: "movie", vibeScore: 91, idealEnergy: 20, quiet: true, photoQuery: "cozy living room blanket movie night" },
  { id: "movie-2", category: "movie", vibeScore: 89, idealEnergy: 30, quiet: false, photoQuery: "popcorn movie projector home" },
  { id: "movie-3", category: "movie", vibeScore: 90, idealEnergy: 25, quiet: true, photoQuery: "cocoa blanket tv evening" },
  { id: "domestic-1", category: "domestic", vibeScore: 93, idealEnergy: 80, quiet: false, photoQuery: "coastal road trip sea" },
  { id: "domestic-2", category: "domestic", vibeScore: 92, idealEnergy: 50, quiet: true, photoQuery: "forest cabin morning mist" },
  { id: "domestic-3", category: "domestic", vibeScore: 88, idealEnergy: 60, quiet: false, photoQuery: "traditional village street tea" },
  { id: "overseas-1", category: "overseas", vibeScore: 95, idealEnergy: 85, quiet: false, photoQuery: "osaka street food neon" },
  { id: "overseas-2", category: "overseas", vibeScore: 93, idealEnergy: 80, quiet: false, photoQuery: "taipei night market lanterns" },
  { id: "overseas-3", category: "overseas", vibeScore: 94, idealEnergy: 45, quiet: true, photoQuery: "japan onsen ryokan" },
  { id: "cafe-1", category: "cafe", vibeScore: 92, idealEnergy: 45, quiet: true, photoQuery: "cozy cafe latte window light" },
  { id: "cafe-2", category: "cafe", vibeScore: 90, idealEnergy: 30, quiet: true, photoQuery: "bookstore cafe coffee reading" },
  { id: "cafe-3", category: "cafe", vibeScore: 89, idealEnergy: 55, quiet: false, photoQuery: "dessert cafe pastry" },
];

export const QUEST_META_BY_ID = Object.fromEntries(QUEST_META.map((meta) => [meta.id, meta])) as Record<
  string,
  QuestMeta
>;
