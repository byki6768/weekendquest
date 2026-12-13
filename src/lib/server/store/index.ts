import { isAdminConfigured } from "../firebaseAdmin";
import { createFileStore } from "./fileStore";
import { createFirestoreStore } from "./firestoreStore";
import type { DataStore } from "./types";

let store: DataStore | null = null;

/** Firestore when the Firebase service account is configured, otherwise a local JSON file (no keys needed). */
export function getStore(): DataStore {
  if (!store) store = isAdminConfigured() ? createFirestoreStore() : createFileStore();
  return store;
}

export type { Account, DataStore, SearchRecord } from "./types";