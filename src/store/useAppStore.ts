"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_ORDER } from "@/lib/categories";
import { EMPTY_SNAPSHOT, sanitizeSnapshot } from "@/lib/cloudState";
import type { SessionInfo } from "@/lib/identity";
import { DEFAULT_THEME, isArtUnlocked, isThemeId, isThemeUnlocked, type CardThemeId } from "@/lib/levels";
import { BADGE_BONUS_XP, FIT_XP, SAVE_XP, levelFromXp, xpClaimKey } from "@/lib/xp";
import type {
  AmbientMode,
  BadgeId,
  CategoryId,
  LayoutMode,
  Lang,
  MotionPref,
  Profile,
  Quest,
  QuestCategoryId,
  ResolvedLayout,
  ScreenId,
  Stamp,
  Timeframe,
} from "@/lib/types";
import { AUTH_SCREENS } from "@/lib/types";

export type ModalId = "gacha" | "passport" | "badges" | "pocket" | "levels";

export interface ToastItem {
  id: number;
  messageKey: string;
  vars?: Record<string, string | number>;
  kind: "success" | "info";
}

export interface HeroState {
  from: { top: number; left: number; width: number; height: number };
  to: { top: number; left: number; width: number; height: number };
  background: string;
  radius: number;
  /** Called while the overlay fully covers the stage, so the screen can swap underneath. */
  onCovered: () => void;
}

const SCREEN_ORDER: Record<ScreenId, number> = {
  login: -3,
  signup: -2,
  guestSetup: -2,
  signupEmail: -1,
  signupPhone: -1,
  lobby: 0,
  lab: 1,
  mypage: 1,
  traits: 1,
  timeframe: 2,
  aiLoading: 3,
  suggestions: 4,
  report: 5,
};

let toastCounter = 0;

interface AppState {
  hydrated: boolean;

  // Preferences (persisted)
  lang: Lang;
  layoutMode: LayoutMode;
  motionPref: MotionPref;
  ambient: AmbientMode;
  tutorialSeen: boolean;

  // Runtime layout
  resolvedLayout: ResolvedLayout;

  // Flow state machine
  screen: ScreenId;
  direction: 1 | -1;
  selectedCategory: QuestCategoryId | null;
  energy: number;
  timeframe: Timeframe;
  quests: Quest[];
  questSource: "gemini" | "mock" | null;
  decisions: Record<string, "like" | "pass">;
  activeQuestId: string | null;

  // Account (persisted). The signed cookie lives in the browser; this mirror drives routing and the UI.
  session: SessionInfo | null;

  // Persisted game state
  profile: Profile | null;
  savedQuests: Quest[];
  cardOrder: CategoryId[];
  reorderCount: number;
  xp: number;
  stamps: Stamp[];
  badges: BadgeId[];
  cardTheme: CardThemeId;
  /** Pinned HUD illustration (index), or null for a random unlocked one on every app start. */
  hudArt: number | null;
  xpClaims: string[];

  // Overlays
  modal: ModalId | null;
  rewardQueue: BadgeId[];
  levelUp: number | null;
  toasts: ToastItem[];
  pocketBump: number;
  hero: HeroState | null;

  // Actions
  setHydrated: () => void;
  setLang: (lang: Lang) => void;
  setLayoutMode: (mode: LayoutMode) => void;
  setResolvedLayout: (layout: ResolvedLayout) => void;
  setMotionPref: (pref: MotionPref) => void;
  setAmbient: (mode: AmbientMode) => void;
  setTutorialSeen: () => void;

  navigate: (screen: ScreenId) => void;
  /** Signs in: replaces the on-device game state with the account's saved snapshot and opens the lobby. */
  startSession: (session: SessionInfo, snapshot: unknown) => void;
  /** Signs out: clears the account and every piece of account data from this device. */
  endSession: () => void;
  selectCategory: (category: QuestCategoryId | null) => void;
  setEnergy: (energy: number) => void;
  setTimeframe: (timeframe: Timeframe) => void;
  setQuests: (quests: Quest[], source: "gemini" | "mock") => void;
  decide: (quest: Quest, decision: "like" | "pass") => void;
  resetDecisions: () => void;
  setActiveQuest: (id: string | null) => void;
  removeSaved: (id: string) => void;
  toggleSaved: (quest: Quest) => void;

  saveProfile: (profile: Profile) => void;
  commitOrder: (order: CategoryId[]) => void;
  resetOrder: () => void;
  addXp: (amount: number) => void;
  /** Grants XP once per key. Returns true when the XP was actually granted. */
  claimXp: (key: string, amount: number, silent?: boolean) => boolean;
  setCardTheme: (id: CardThemeId) => void;
  setHudArt: (index: number | null) => void;
  addStamp: (stamp: Stamp) => void;
  /** Records "it suited me" / "not for me" for a stamped quest (tap the same answer again to clear it). */
  rateStamp: (stampId: string, fit: "match" | "miss") => void;
  unlockBadge: (id: BadgeId) => void;
  claimReward: () => void;
  previewReward: (id: BadgeId) => void;
  dismissLevelUp: () => void;
  previewLevelUp: () => void;

  openModal: (modal: ModalId) => void;
  closeModal: () => void;
  pushToast: (messageKey: string, vars?: ToastItem["vars"], kind?: ToastItem["kind"]) => void;
  dismissToast: (id: number) => void;
  setHero: (hero: HeroState | null) => void;
}

function isValidOrder(order: unknown): order is CategoryId[] {
  return (
    Array.isArray(order) &&
    order.length === DEFAULT_ORDER.length &&
    DEFAULT_ORDER.every((id) => order.includes(id))
  );
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      lang: "en",
      layoutMode: "auto",
      motionPref: "system",
      ambient: "off",
      tutorialSeen: false,
      resolvedLayout: "mobile_portrait",

      screen: "lobby",
      direction: 1,
      selectedCategory: null,
      energy: 60,
      timeframe: "ai",
      quests: [],
      questSource: null,
      decisions: {},
      activeQuestId: null,

      session: null,
      profile: null,
      savedQuests: [],
      cardOrder: DEFAULT_ORDER,
      reorderCount: 0,
      xp: 0,
      stamps: [],
      badges: [],
      cardTheme: DEFAULT_THEME,
      hudArt: null,
      xpClaims: [],

      modal: null,
      rewardQueue: [],
      levelUp: null,
      toasts: [],
      pocketBump: 0,
      hero: null,

      setHydrated: () => set({ hydrated: true }),
      setLang: (lang) => set({ lang }),
      setLayoutMode: (layoutMode) => set({ layoutMode }),
      setResolvedLayout: (resolvedLayout) => set({ resolvedLayout }),
      setMotionPref: (motionPref) => set({ motionPref }),
      setAmbient: (ambient) => set({ ambient }),
      setTutorialSeen: () => set({ tutorialSeen: true }),

      startSession: (session, snapshot) =>
        set({
          session,
          ...sanitizeSnapshot(snapshot),
          screen: "lobby",
          direction: 1,
          selectedCategory: null,
          quests: [],
          questSource: null,
          decisions: {},
          activeQuestId: null,
          modal: null,
          rewardQueue: [],
          levelUp: null,
          pocketBump: 0,
        }),
      endSession: () =>
        set({
          session: null,
          ...EMPTY_SNAPSHOT,
          screen: "login",
          direction: -1,
          selectedCategory: null,
          quests: [],
          questSource: null,
          decisions: {},
          activeQuestId: null,
          modal: null,
          rewardQueue: [],
          levelUp: null,
          pocketBump: 0,
          stamps: [],
          badges: [],
        }),
      navigate: (target) => {
        // Without an account only the lobby preview and the login / sign-up screens exist.
        const open = get().session || target === "lobby" || AUTH_SCREENS.includes(target);
        const screen = open ? target : "login";
        const from = get().screen;
        const delta = SCREEN_ORDER[screen] - SCREEN_ORDER[from];
        set({ screen, direction: delta < 0 ? -1 : 1 });
      },
      selectCategory: (selectedCategory) => set({ selectedCategory }),
      setEnergy: (energy) => set({ energy }),
      setTimeframe: (timeframe) => set({ timeframe }),
      setQuests: (quests, questSource) => set({ quests, questSource, decisions: {} }),
      decide: (quest, decision) => {
        const state = get();
        const next: Partial<AppState> = { decisions: { ...state.decisions, [quest.id]: decision } };
        const isNewSave = decision === "like" && !state.savedQuests.some((saved) => saved.id === quest.id);
        if (isNewSave) {
          next.savedQuests = [quest, ...state.savedQuests].slice(0, 30);
          next.pocketBump = state.pocketBump + 1;
        }
        set(next);
        if (decision === "like") {
          const granted = isNewSave && get().claimXp(xpClaimKey("save", quest.id), SAVE_XP, true);
          if (granted) get().pushToast("toast.questSavedXp", { xp: SAVE_XP }, "success");
          else get().pushToast("toast.questSaved", undefined, "success");
        }
      },
      resetDecisions: () => set({ decisions: {} }),
      setActiveQuest: (activeQuestId) => set({ activeQuestId }),
      removeSaved: (id) => set({ savedQuests: get().savedQuests.filter((quest) => quest.id !== id) }),
      toggleSaved: (quest) => {
        const state = get();
        if (state.savedQuests.some((saved) => saved.id === quest.id)) {
          set({ savedQuests: state.savedQuests.filter((saved) => saved.id !== quest.id) });
          get().pushToast("toast.questUnsaved", undefined, "info");
        } else {
          set({ savedQuests: [quest, ...state.savedQuests].slice(0, 30), pocketBump: state.pocketBump + 1 });
          const granted = get().claimXp(xpClaimKey("save", quest.id), SAVE_XP, true);
          if (granted) get().pushToast("toast.questSavedXp", { xp: SAVE_XP }, "success");
          else get().pushToast("toast.questSaved", undefined, "success");
        }
      },

      saveProfile: (profile) => set({ profile }),

      commitOrder: (order) => {
        const state = get();
        if (!isValidOrder(order) || order.join() === state.cardOrder.join()) return;
        const reorderCount = state.reorderCount + 1;
        set({ cardOrder: order, reorderCount });
        get().pushToast("toast.orderSaved", undefined, "info");
        if (reorderCount >= 3) get().unlockBadge("neatFreak");
      },
      resetOrder: () => {
        set({ cardOrder: DEFAULT_ORDER });
        get().pushToast("toast.orderReset", undefined, "info");
      },

      addXp: (amount) => {
        const state = get();
        const xp = state.xp + amount;
        const before = levelFromXp(state.xp);
        const after = levelFromXp(xp);
        set({ xp, levelUp: after > before ? Math.max(after, state.levelUp ?? 0) : state.levelUp });
      },
      claimXp: (key, amount, silent = false) => {
        const state = get();
        if (state.xpClaims.includes(key)) return false;
        set({ xpClaims: [...state.xpClaims, key].slice(-400) });
        get().addXp(amount);
        if (!silent) get().pushToast("toast.xpGain", { xp: amount }, "success");
        return true;
      },
      setCardTheme: (id) => {
        if (isThemeId(id) && isThemeUnlocked(id, levelFromXp(get().xp))) set({ cardTheme: id });
      },
      setHudArt: (index) => {
        if (index === null || isArtUnlocked(index, levelFromXp(get().xp))) set({ hudArt: index });
      },
      addStamp: (stamp) => set({ stamps: [stamp, ...get().stamps] }),
      rateStamp: (stampId, fit) => {
        const stamps = get().stamps;
        const target = stamps.find((stamp) => stamp.id === stampId);
        if (!target) return;
        const next = target.fit === fit ? undefined : fit;
        set({ stamps: stamps.map((stamp) => (stamp.id === stampId ? { ...stamp, fit: next } : stamp)) });
        if (next && get().claimXp(`fit:${stampId}`, FIT_XP, true)) get().pushToast("toast.fitXp", { xp: FIT_XP }, "success");
      },
      unlockBadge: (id) => {
        const state = get();
        if (state.badges.includes(id)) return;
        set({ badges: [...state.badges, id], rewardQueue: [...state.rewardQueue, id] });
      },
      claimReward: () => {
        const [, ...rest] = get().rewardQueue;
        set({ rewardQueue: rest });
        get().addXp(BADGE_BONUS_XP);
      },
      previewReward: (id) => set({ rewardQueue: [...get().rewardQueue, id] }),
      dismissLevelUp: () => set({ levelUp: null }),
      previewLevelUp: () => set({ levelUp: levelFromXp(get().xp) }),

      // Modals (gacha, pocket, levels...) belong to an account; the lobby preview sends visitors to login instead.
      openModal: (modal) => (get().session ? set({ modal }) : get().navigate("login")),
      closeModal: () => set({ modal: null }),
      pushToast: (messageKey, vars, kind = "success") => {
        toastCounter += 1;
        const toast: ToastItem = { id: toastCounter, messageKey, vars, kind };
        set({ toasts: [...get().toasts.slice(-2), toast] });
      },
      dismissToast: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
      setHero: (hero) => set({ hero }),
    }),
    {
      name: "weekendquest-state-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        lang: state.lang,
        layoutMode: state.layoutMode,
        motionPref: state.motionPref,
        ambient: state.ambient,
        tutorialSeen: state.tutorialSeen,
        profile: state.profile,
        energy: state.energy,
        timeframe: state.timeframe,
        session: state.session,
        savedQuests: state.savedQuests,
        cardOrder: state.cardOrder,
        reorderCount: state.reorderCount,
        xp: state.xp,
        stamps: state.stamps,
        badges: state.badges,
        cardTheme: state.cardTheme,
        hudArt: state.hudArt,
        xpClaims: state.xpClaims,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<AppState>;
        return {
          ...current,
          ...saved,
          session:
            saved.session && new Date(saved.session.expiresAt).getTime() > Date.now() ? saved.session : null,
          cardOrder: isValidOrder(saved.cardOrder) ? saved.cardOrder : current.cardOrder,
          cardTheme: isThemeId(saved.cardTheme) ? saved.cardTheme : current.cardTheme,
          hudArt: typeof saved.hudArt === "number" ? saved.hudArt : null,
          xpClaims: Array.isArray(saved.xpClaims) ? saved.xpClaims : [],
        };
      },
    },
  ),
);
