import type { CategoryDef } from "./categories";
import type { CategoryId } from "./types";

/** Titles exist for levels 1..MAX_TITLE_LEVEL; higher levels keep the last title. */
export const MAX_TITLE_LEVEL = 10;

export function titleKey(level: number): string {
  return `levels.titles.${Math.min(Math.max(1, Math.floor(level)), MAX_TITLE_LEVEL)}`;
}

/** Level at which each of the 20 HUD illustrations (same order as `HudArt`) becomes available. */
export const ART_UNLOCK_LEVELS: readonly number[] = [
  1, 1, 1, 1, 1, // picnic, camping, balloon, beach, coffee
  2, 2, 2, 2, // film, train, bicycle, mountains
  3, 3, 3, // cat, kite, icecream
  4, 4, 4, // sailboat, ferris, lanterns
  5, 5, // cabin, blossom
  6, 6, 6, // roadtrip, stars, airplane
];

export const HUD_ART_TOTAL = ART_UNLOCK_LEVELS.length;

export function isArtUnlocked(index: number, level: number): boolean {
  return (ART_UNLOCK_LEVELS[index] ?? Infinity) <= level;
}

/** Indices of every HUD illustration available at `level`. */
export function unlockedArtIndices(level: number): number[] {
  return ART_UNLOCK_LEVELS.map((_, index) => index).filter((index) => isArtUnlocked(index, level));
}

export type CardThemeId = "classic" | "sorbet" | "cotton" | "sunset" | "forest";

type Palette = Record<CategoryId, readonly [string, string]>;

export interface CardTheme {
  id: CardThemeId;
  unlockLevel: number;
  /** [from, to] gradient stops for every wallet card. All pastel, so dark ink text stays readable. */
  palette: Palette;
}

export const CARD_THEMES: CardTheme[] = [
  {
    id: "classic",
    unlockLevel: 1,
    palette: {
      aiChoice: ["#FFD0B0", "#FFAFA8"],
      hobby: ["#C4F0E6", "#93DACF"],
      friends: ["#FFC9DC", "#FFD6C2"],
      movie: ["#DCD2FC", "#B9BEF6"],
      domestic: ["#C6E1FC", "#9EC6F0"],
      overseas: ["#FFE9A8", "#FFCB8A"],
      cafe: ["#EDD4BC", "#D2AE95"],
    },
  },
  {
    id: "sorbet",
    unlockLevel: 2,
    palette: {
      aiChoice: ["#FFE1B8", "#FFC48C"],
      hobby: ["#D9F2C8", "#B4E0A0"],
      friends: ["#FFD3E8", "#FFB6D4"],
      movie: ["#E3D8FF", "#C9B8F5"],
      domestic: ["#CFF0F5", "#A5DDE8"],
      overseas: ["#FFF1B5", "#FFDD7F"],
      cafe: ["#F2DCC8", "#E0BC9A"],
    },
  },
  {
    id: "cotton",
    unlockLevel: 3,
    palette: {
      aiChoice: ["#FFCFE3", "#F8A8CF"],
      hobby: ["#CDEBFF", "#A3D2F7"],
      friends: ["#FBD3F5", "#E7ADEB"],
      movie: ["#D6D3FF", "#B3AEF5"],
      domestic: ["#C3F0E8", "#9ADBD2"],
      overseas: ["#FFE0EC", "#FFC2D9"],
      cafe: ["#E8D9F5", "#CDB5E6"],
    },
  },
  {
    id: "sunset",
    unlockLevel: 4,
    palette: {
      aiChoice: ["#FFD9A8", "#FF9F8A"],
      hobby: ["#FFE6B0", "#FFC06E"],
      friends: ["#FFC8C0", "#FF9AA2"],
      movie: ["#F6C9E0", "#D79BC4"],
      domestic: ["#FFD7B8", "#F5A98A"],
      overseas: ["#FFEDB0", "#FFCF6E"],
      cafe: ["#EBCDB2", "#C99A7A"],
    },
  },
  {
    id: "forest",
    unlockLevel: 5,
    palette: {
      aiChoice: ["#D4F5DE", "#9FE0B6"],
      hobby: ["#CBF0E3", "#8FD6C0"],
      friends: ["#E2F5C8", "#BDE08A"],
      movie: ["#D2E8F7", "#9FC7E6"],
      domestic: ["#C8EEE0", "#86CDB3"],
      overseas: ["#F0F5C0", "#D2E48A"],
      cafe: ["#E4DCC2", "#C5B590"],
    },
  },
];

export const DEFAULT_THEME: CardThemeId = "classic";

export const CARD_THEME_BY_ID = Object.fromEntries(CARD_THEMES.map((theme) => [theme.id, theme])) as Record<
  CardThemeId,
  CardTheme
>;

export function isThemeId(value: unknown): value is CardThemeId {
  return typeof value === "string" && value in CARD_THEME_BY_ID;
}

export function isThemeUnlocked(id: CardThemeId, level: number): boolean {
  return CARD_THEME_BY_ID[id].unlockLevel <= level;
}

/** The same card with the colours of the chosen theme. */
export function themedCategory(category: CategoryDef, theme: CardThemeId): CategoryDef {
  const [from, to] = (CARD_THEME_BY_ID[theme] ?? CARD_THEME_BY_ID[DEFAULT_THEME]).palette[category.id];
  return { ...category, from, to };
}

export interface LevelUnlocks {
  themes: CardThemeId[];
  /** Number of HUD illustrations that become available at exactly this level. */
  artCount: number;
}

export function unlocksAtLevel(level: number): LevelUnlocks {
  return {
    themes: CARD_THEMES.filter((theme) => theme.unlockLevel === level).map((theme) => theme.id),
    artCount: ART_UNLOCK_LEVELS.filter((unlock) => unlock === level).length,
  };
}
