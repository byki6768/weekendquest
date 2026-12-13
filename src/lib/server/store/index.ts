import { createFileStore } from "./fileStore";
import { createSupabaseStore } from "./supabaseStore";
import type { DataStore } from "./types";

let store: DataStore | null = null;

/** Supabase when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set, otherwise a local JSON file (no keys needed). */
export function getStore(): DataStore {
  if (!store) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    store = url && key ? createSupabaseStore(url, key) : createFileStore();
  }
  return store;
}

export type { Account, DataStore, SearchRecord } from "./types";
