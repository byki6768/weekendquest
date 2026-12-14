import type { QuestCategoryId, Stamp } from "./types";

export interface FitRow {
  category: QuestCategoryId;
  match: number;
  miss: number;
}

/** Categories ranked by how often the player said "it suited me" (ties: fewer misses first). Needs >= 1 match. */
export function topFitCategories(stamps: Stamp[], limit = 3): FitRow[] {
  const rows = new Map<QuestCategoryId, FitRow>();
  for (const stamp of stamps) {
    if (stamp.fit !== "match" && stamp.fit !== "miss") continue;
    const row = rows.get(stamp.category) ?? { category: stamp.category, match: 0, miss: 0 };
    if (stamp.fit === "match") row.match += 1;
    else row.miss += 1;
    rows.set(stamp.category, row);
  }
  return Array.from(rows.values())
    .filter((row) => row.match > 0)
    .sort((a, b) => b.match - a.match || a.miss - b.miss)
    .slice(0, limit);
}

export function ratedCount(stamps: Stamp[]): number {
  return stamps.filter((stamp) => stamp.fit === "match" || stamp.fit === "miss").length;
}
