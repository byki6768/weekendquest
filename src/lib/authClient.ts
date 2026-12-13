import { GoogleSignInError, getGoogleAccessToken, isGoogleConfigured } from "./googleSignIn";
import { mergeSnapshots, sanitizeSnapshot, type GameSnapshot } from "./cloudState";
import type { SessionInfo } from "./identity";
import type { Quest, Timeframe } from "./types";
import { useAppStore } from "@/store/useAppStore";

/** Error codes returned by the /api/auth routes (translated in the UI under `authErrors.*`). */
export type AuthErrorCode =
  | "invalid_input"
  | "invalid_email"
  | "invalid_phone"
  | "invalid_nickname"
  | "invalid_credentials"
  | "already_registered"
  | "rate_limited"
  | "wrong_password"
  | "no_password"
  | "google_not_configured"
  | "google_unverified"
  | "google_cancelled"
  | "unauthorized"
  | "network";

type Result<T> = { ok: true; data: T } | { ok: false; error: AuthErrorCode };

async function call<T>(url: string, method: string, body?: unknown): Promise<Result<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
    });
    const json = (await response.json().catch(() => ({}))) as T & { error?: string };
    if (!response.ok) return { ok: false, error: (json.error as AuthErrorCode) ?? "invalid_input" };
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: "network" };
  }
}

export type Credentials =
  | { method: "email"; email: string; password: string }
  | { method: "phone"; countryCode: string; phone: string; password: string };

async function fetchSnapshot(): Promise<unknown> {
  const result = await call<{ snapshot: unknown }>("/api/me/sync", "GET");
  return result.ok ? result.data.snapshot : null;
}

/** Opens the game for a freshly authenticated user, loading their saved progress first. */
async function enter(session: SessionInfo): Promise<void> {
  const snapshot = await fetchSnapshot();
  useAppStore.getState().startSession(session, snapshot);
}

export async function logIn(credentials: Credentials): Promise<Result<SessionInfo>> {
  const result = await call<{ session: SessionInfo }>("/api/auth/login", "POST", credentials);
  if (!result.ok) return result;
  await enter(result.data.session);
  return { ok: true, data: result.data.session };
}

export async function signUp(credentials: Credentials): Promise<Result<SessionInfo>> {
  const result = await call<{ session: SessionInfo }>("/api/auth/signup", "POST", credentials);
  if (!result.ok) return result;
  await enter(result.data.session);
  return { ok: true, data: result.data.session };
}

/** Guest start: the nickname is the ID. The chosen MBTI is stored in the guest's profile. */
export async function startGuest(nickname: string, mbti: string): Promise<Result<SessionInfo>> {
  const result = await call<{ session: SessionInfo }>("/api/auth/guest", "POST", { nickname });
  if (!result.ok) return result;
  await enter(result.data.session);
  useAppStore.getState().saveProfile({ nickname: result.data.session.label, mbti });
  return { ok: true, data: result.data.session };
}

export const canUseRealGoogle = isGoogleConfigured;

/** Google login. With a Google client ID it uses the Google popup; otherwise `demoEmail` drives the localhost demo. */
export async function googleLogIn(demoEmail?: string): Promise<Result<SessionInfo>> {
  let body: { accessToken: string } | { mockEmail: string };
  if (isGoogleConfigured()) {
    try {
      body = { accessToken: await getGoogleAccessToken() };
    } catch (error) {
      return { ok: false, error: error instanceof GoogleSignInError && error.code === "cancelled" ? "google_cancelled" : "google_unverified" };
    }
  } else {
    body = { mockEmail: demoEmail ?? "" };
  }
  const result = await call<{ session: SessionInfo }>("/api/auth/google", "POST", body);
  if (!result.ok) return result;
  await enter(result.data.session);
  return { ok: true, data: result.data.session };
}

/** Pushes the latest progress, then signs out and wipes the account data from this device. */
export async function logOut(): Promise<void> {
  await pushSnapshot().catch(() => undefined);
  await call("/api/auth/logout", "POST");
  useAppStore.getState().endSession();
}

export async function deleteAccount(): Promise<Result<unknown>> {
  const result = await call("/api/auth/account", "DELETE");
  if (result.ok) useAppStore.getState().endSession();
  return result;
}

export function changePassword(currentPassword: string, newPassword: string): Promise<Result<{ ok: true }>> {
  return call("/api/auth/password", "POST", { currentPassword, newPassword });
}

// ---------- progress sync ----------

export function currentSnapshot(): GameSnapshot {
  const state = useAppStore.getState();
  return {
    profile: state.profile,
    xp: state.xp,
    stamps: state.stamps,
    badges: state.badges,
    savedQuests: state.savedQuests,
    reorderCount: state.reorderCount,
    cardOrder: state.cardOrder,
    cardTheme: state.cardTheme,
    hudArt: state.hudArt,
    xpClaims: state.xpClaims,
    energy: state.energy,
    timeframe: state.timeframe,
  };
}

export async function pushSnapshot(): Promise<boolean> {
  if (!useAppStore.getState().session) return false;
  const result = await call("/api/me/sync", "PUT", currentSnapshot());
  return result.ok;
}

/** Merges the server copy into this device (used when the app starts with an existing session). */
export async function pullAndMerge(): Promise<"ok" | "expired" | "offline"> {
  const result = await call<{ snapshot: unknown }>("/api/me/sync", "GET");
  if (!result.ok) return result.error === "unauthorized" ? "expired" : "offline";
  if (result.data.snapshot) {
    const merged = mergeSnapshots(currentSnapshot(), sanitizeSnapshot(result.data.snapshot));
    useAppStore.setState(merged);
  }
  return "ok";
}

// ---------- search history ----------

export interface SearchHistoryItem {
  id: string;
  createdAt: string;
  category: string;
  timeframe: Timeframe;
  energy: number;
  source: "gemini" | "mock";
  quests: Quest[];
}

export async function recordSearch(item: Omit<SearchHistoryItem, "id" | "createdAt">): Promise<void> {
  if (!useAppStore.getState().session) return;
  await call("/api/me/searches", "POST", item);
}

export async function fetchSearches(): Promise<Result<SearchHistoryItem[]>> {
  const result = await call<{ searches: SearchHistoryItem[] }>("/api/me/searches", "GET");
  return result.ok ? { ok: true, data: result.data.searches } : result;
}
