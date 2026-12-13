import type { AccountKind } from "@/lib/identity";
import type { CardPhoto, HudPhoto, Quest, Timeframe } from "@/lib/types";

export interface Account {
  id: string;
  kind: AccountKind;
  /** Normalised ID: lower-case email, "+<country><number>" or lower-case guest nickname. */
  loginId: string;
  /** What to show the user (email, phone number, nickname). */
  display: string;
  /** scrypt hash. Never returned to the browser; absent for google / guest accounts. */
  passwordHash: string | null;
  createdAt: string;
  lastLoginAt: string;
  /** Data is deleted after this moment (guest: 72 h after creation, member: 100 days after the last login). */
  expiresAt: string;
}

export interface StoredSnapshot {
  data: unknown;
  updatedAt: string;
}

export interface SearchRecord {
  id: string;
  accountId: string;
  createdAt: string;
  category: string;
  timeframe: Timeframe;
  energy: number;
  source: "gemini" | "mock";
  quests: Quest[];
}

/** Everything the app persists on the server. Implemented by a JSON file (local, no keys) and by Firestore (production). */
export interface DataStore {
  readonly name: "file" | "firestore";
  findAccount(kind: AccountKind, loginId: string): Promise<Account | null>;
  getAccount(id: string): Promise<Account | null>;
  createAccount(account: Account): Promise<void>;
  updateAccount(
    id: string,
    patch: Partial<Pick<Account, "passwordHash" | "lastLoginAt" | "expiresAt" | "display">>,
  ): Promise<void>;
  deleteAccount(id: string): Promise<void>;
  getSnapshot(accountId: string): Promise<StoredSnapshot | null>;
  putSnapshot(accountId: string, data: unknown): Promise<void>;
  addSearch(record: SearchRecord): Promise<void>;
  listSearches(accountId: string, limit: number): Promise<SearchRecord[]>;
  /** Shared pool of lobby card background photos (not tied to an account). */
  listCardPhotos(): Promise<CardPhoto[]>;
  addCardPhoto(photo: CardPhoto): Promise<void>;
  /** Removes photos created before `cutoff` (ISO time). Returns how many were removed. */
  deleteCardPhotosBefore(cutoff: string): Promise<number>;
  /** Shared pool of level-card photos (newest first is up to the caller). */
  listHudPhotos(): Promise<HudPhoto[]>;
  addHudPhoto(photo: HudPhoto): Promise<void>;
  deleteHudPhotos(ids: string[]): Promise<void>;
  /** Deletes up to `limit` expired accounts together with their data. Returns how many were removed. */
  deleteExpired(now: Date, limit: number): Promise<number>;
}

export const MAX_SEARCHES_PER_ACCOUNT = 30;
