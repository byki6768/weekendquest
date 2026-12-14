export type Lang = "en" | "ko" | "ja";
export const LANGS: Lang[] = ["en", "ko", "ja"];

export type ResolvedLayout = "mobile_portrait" | "mobile_landscape" | "desktop";
export type LayoutMode = "auto" | ResolvedLayout;
export const LAYOUT_MODES: LayoutMode[] = ["auto", "mobile_portrait", "mobile_landscape", "desktop"];

export type ScreenId =
  | "lobby"
  | "login"
  | "signup"
  | "signupEmail"
  | "signupPhone"
  | "guestSetup"
  | "mypage"
  | "traits"
  | "timeframe"
  | "aiLoading"
  | "suggestions"
  | "report"
  | "lab";

export type CategoryId =
  | "aiChoice"
  | "hobby"
  | "friends"
  | "movie"
  | "domestic"
  | "overseas"
  | "cafe";

export type QuestCategoryId = Exclude<CategoryId, "aiChoice">;

/** Screens (besides the lobby preview) an unauthenticated user may see. Everything else needs a session. */
export const AUTH_SCREENS: ScreenId[] = ["login", "signup", "signupEmail", "signupPhone", "guestSetup"];

export type Timeframe = "ai" | "fri" | "sat" | "sun" | "weekend" | "fri_sun";
export type DayId = "fri" | "sat" | "sun";

export type BadgeId = "neatFreak" | "curiousExplorer" | "fateSeeker" | "weekendPioneer" | "selfDiscoverer";

export type MotionPref = "system" | "full" | "reduced";
export const MOTION_PREFS: MotionPref[] = ["system", "full", "reduced"];
export type AmbientMode = "off" | "sparkle" | "snow" | "rain";

export type MbtiAxis = "ei" | "ns" | "ft" | "pj";

export interface Profile {
  nickname: string;
  /** Four letters, e.g. "ENFP". */
  mbti: string;
  /** Taste chips picked on the My Traits page (at most one option per group). */
  tastes?: Partial<Record<TasteGroupId, string>>;
}

export type TasteGroupId = "setting" | "budget" | "distance" | "company";

export interface Quest {
  /** Unique within a suggestion batch, e.g. "hobby-1:sat". */
  id: string;
  day: DayId;
  category: QuestCategoryId;
  title: string;
  summary: string;
  duration: string;
  budget: string;
  vibeScore: number;
  steps: string[];
  checklist: string[];
  moodTip: string;
  /** Short English search phrase for the photo provider. */
  photoQuery: string;
}

export interface Stamp {
  id: string;
  questId: string;
  title: string;
  category: QuestCategoryId;
  day: DayId;
  /** ISO date string. */
  stampedAt: string;
  xp: number;
  /** The player's own verdict after the quest: "match" = it suited me, "miss" = not for me. */
  fit?: "match" | "miss";
}

export interface QuestRequest {
  category: QuestCategoryId;
  mbti: string;
  energy: number;
  timeframe: Timeframe;
  lang: Lang;
}

export interface QuestResponse {
  source: "gemini" | "mock";
  /** Which Gemini model produced the data (only for source "gemini"). */
  model?: string;
  quests: Quest[];
}

export interface PhotoInfo {
  url: string;
  avgColor: string;
  alt: string;
  photographerName: string;
  photographerUrl: string;
  /** Which service the photo came from (shown in the credit line). */
  provider: "unsplash" | "pexels";
  /** Link to the provider's site (the credit must link back to it). */
  providerUrl: string;
}

/** A stock photo used as the (semi-transparent) background of a lobby card. Shared by server and browser. */
export interface CardPhoto {
  id: string;
  cardId: CategoryId;
  /** Unsplash photo id, used to avoid picking the same photo twice for a card. */
  sourceId: string;
  url: string;
  avgColor: string;
  alt: string;
  photographerName: string;
  photographerUrl: string;
  providerUrl: string;
  /** ISO time the photo entered the pool; photos older than 30 days are removed. */
  createdAt: string;
}

/** A stock photo shown in the lobby level card. One photo per level theme at first, then one new photo per day. */
export interface HudPhoto {
  id: string;
  /** The level theme (1..10) the photo was searched for. */
  level: number;
  sourceId: string;
  url: string;
  avgColor: string;
  alt: string;
  photographerName: string;
  photographerUrl: string;
  providerUrl: string;
  createdAt: string;
}
