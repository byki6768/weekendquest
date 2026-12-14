import type { BadgeId } from "./types";

export interface BadgeDef {
  id: BadgeId;
  /** Gradient used for the badge medal. */
  from: string;
  to: string;
}

export const BADGES: BadgeDef[] = [
  { id: "neatFreak", from: "#9ADFCF", to: "#6CC4B6" },
  { id: "curiousExplorer", from: "#BDB0F6", to: "#98A0EE" },
  { id: "fateSeeker", from: "#F8B48A", to: "#F0888F" },
  { id: "weekendPioneer", from: "#FBD27A", to: "#F2AE6B" },
  { id: "selfDiscoverer", from: "#F6B5D5", to: "#D69BEA" },
];

export const BADGE_BY_ID = Object.fromEntries(BADGES.map((badge) => [badge.id, badge])) as Record<
  BadgeId,
  BadgeDef
>;
