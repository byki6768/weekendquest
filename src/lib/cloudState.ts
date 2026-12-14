import { DEFAULT_ORDER } from "./categories";
import { sanitizeTastes } from "./tastes";
import { isThemeId, type CardThemeId } from "./levels";
import type { BadgeId, CategoryId, Profile, Quest, Stamp, Timeframe } from "./types";

/** The part of the app state that belongs to an account and is mirrored to the server. */
export interface GameSnapshot {
  profile: Profile | null;
  xp: number;
  stamps: Stamp[];
  badges: BadgeId[];
  savedQuests: Quest[];
  reorderCount: number;
  cardOrder: CategoryId[];
  cardTheme: CardThemeId;
  hudArt: number | null;
  xpClaims: string[];
  energy: number;
  timeframe: Timeframe;
}

export const EMPTY_SNAPSHOT: GameSnapshot = {
  profile: null,
  xp: 0,
  stamps: [],
  badges: [],
  savedQuests: [],
  reorderCount: 0,
  cardOrder: DEFAULT_ORDER,
  cardTheme: "classic",
  hudArt: null,
  xpClaims: [],
  energy: 60,
  timeframe: "ai",
};

const TIMEFRAMES: Timeframe[] = ["ai", "fri", "sat", "sun", "weekend", "fri_sun"];

function isOrder(value: unknown): value is CategoryId[] {
  return Array.isArray(value) && value.length === DEFAULT_ORDER.length && DEFAULT_ORDER.every((id) => value.includes(id));
}

/** Turns whatever the server returned into a safe snapshot (unknown or malformed fields fall back to defaults). */
export function sanitizeSnapshot(raw: unknown): GameSnapshot {
  const data = (typeof raw === "object" && raw !== null ? raw : {}) as Partial<Record<keyof GameSnapshot, unknown>>;
  const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
  const profile = data.profile as Profile | null | undefined;
  return {
    profile:
      profile && typeof profile.nickname === "string" && typeof profile.mbti === "string"
        ? { ...profile, tastes: sanitizeTastes(profile.tastes) }
        : null,
    xp: typeof data.xp === "number" && data.xp >= 0 ? data.xp : 0,
    stamps: list<Stamp>(data.stamps),
    badges: list<BadgeId>(data.badges),
    savedQuests: list<Quest>(data.savedQuests).slice(0, 30),
    reorderCount: typeof data.reorderCount === "number" ? data.reorderCount : 0,
    cardOrder: isOrder(data.cardOrder) ? data.cardOrder : DEFAULT_ORDER,
    cardTheme: isThemeId(data.cardTheme) ? data.cardTheme : "classic",
    hudArt: typeof data.hudArt === "number" ? data.hudArt : null,
    xpClaims: list<string>(data.xpClaims).slice(-400),
    energy: typeof data.energy === "number" ? data.energy : 60,
    timeframe: TIMEFRAMES.includes(data.timeframe as Timeframe) ? (data.timeframe as Timeframe) : "ai",
  };
}

/** Never lose progress on either side: counters take the max, collections are unions, preferences prefer local. */
export function mergeSnapshots(local: GameSnapshot, remote: GameSnapshot): GameSnapshot {
  const stamps = [...local.stamps];
  for (const stamp of remote.stamps) {
    const index = stamps.findIndex((item) => item.id === stamp.id);
    if (index === -1) stamps.push(stamp);
    else if (!stamps[index].fit && stamp.fit) stamps[index] = { ...stamps[index], fit: stamp.fit };
  }
  const saved = [...local.savedQuests];
  for (const quest of remote.savedQuests) if (!saved.some((item) => item.id === quest.id)) saved.push(quest);
  return {
    ...local,
    profile: local.profile ?? remote.profile,
    xp: Math.max(local.xp, remote.xp),
    stamps: stamps.sort((a, b) => b.stampedAt.localeCompare(a.stampedAt)),
    badges: Array.from(new Set([...local.badges, ...remote.badges])),
    savedQuests: saved.slice(0, 30),
    reorderCount: Math.max(local.reorderCount, remote.reorderCount),
    xpClaims: Array.from(new Set([...local.xpClaims, ...remote.xpClaims])).slice(-400),
  };
}
