import type { TasteGroupId } from "./types";

/** Taste chips on the My Traits page. Each group allows at most one option; tapping it again clears it. */
export const TASTE_GROUPS: ReadonlyArray<{ id: TasteGroupId; options: readonly string[] }> = [
  { id: "setting", options: ["indoor", "outdoor"] },
  { id: "budget", options: ["thrifty", "balanced", "treat"] },
  { id: "distance", options: ["nearby", "daytrip"] },
  { id: "company", options: ["solo", "friends", "family"] },
];

export type Tastes = Partial<Record<TasteGroupId, string>>;

/** Keeps only known groups with known options (anything else coming from storage or the server is dropped). */
export function sanitizeTastes(raw: unknown): Tastes {
  const result: Tastes = {};
  if (typeof raw !== "object" || raw === null) return result;
  const data = raw as Record<string, unknown>;
  for (const group of TASTE_GROUPS) {
    const value = data[group.id];
    if (typeof value === "string" && group.options.includes(value)) result[group.id] = value;
  }
  return result;
}

export function sameTastes(a: Tastes, b: Tastes): boolean {
  return TASTE_GROUPS.every((group) => a[group.id] === b[group.id]);
}
