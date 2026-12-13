import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AccountKind } from "@/lib/identity";
import type { CardPhoto, HudPhoto } from "@/lib/types";
import {
  MAX_SEARCHES_PER_ACCOUNT,
  type Account,
  type DataStore,
  type SearchRecord,
  type StoredSnapshot,
} from "./types";

interface Database {
  accounts: Account[];
  snapshots: Record<string, StoredSnapshot>;
  searches: SearchRecord[];
  cardPhotos: CardPhoto[];
  hudPhotos: HudPhoto[];
}

function dataDir(): string {
  if (process.env.WQ_DATA_DIR) return path.resolve(process.env.WQ_DATA_DIR);
  // Vercel's project directory is read-only; /tmp works but is ephemeral (use Firestore in production).
  if (process.env.VERCEL) return path.join(os.tmpdir(), "weekendquest");
  return path.join(process.cwd(), ".data");
}

/** Local, key-less store: one JSON file. All operations run one at a time so concurrent requests cannot clobber it. */
export function createFileStore(): DataStore {
  const file = path.join(dataDir(), "weekendquest.json");
  let queue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<Database> {
    try {
      const parsed = JSON.parse(await fs.readFile(file, "utf8")) as Partial<Database>;
      return {
        accounts: parsed.accounts ?? [],
        snapshots: parsed.snapshots ?? {},
        searches: parsed.searches ?? [],
        cardPhotos: parsed.cardPhotos ?? [],
        hudPhotos: parsed.hudPhotos ?? [],
      };
    } catch {
      return { accounts: [], snapshots: {}, searches: [], cardPhotos: [], hudPhotos: [] };
    }
  }

  async function save(db: Database): Promise<void> {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const temp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(temp, JSON.stringify(db), "utf8");
    await fs.rename(temp, file);
  }

  /** Serialises read-modify-write cycles. */
  function run<T>(task: (db: Database) => T | Promise<T>, write: boolean): Promise<T> {
    const next = queue.then(async () => {
      const db = await load();
      const result = await task(db);
      if (write) await save(db);
      return result;
    });
    queue = next.catch(() => undefined);
    return next;
  }

  return {
    name: "file",
    findAccount: (kind: AccountKind, loginId) =>
      run((db) => db.accounts.find((account) => account.kind === kind && account.loginId === loginId) ?? null, false),
    getAccount: (id) => run((db) => db.accounts.find((account) => account.id === id) ?? null, false),
    createAccount: (account) =>
      run((db) => {
        if (db.accounts.some((item) => item.kind === account.kind && item.loginId === account.loginId)) {
          throw new Error("duplicate");
        }
        db.accounts.push(account);
      }, true),
    updateAccount: (id, patch) =>
      run((db) => {
        const account = db.accounts.find((item) => item.id === id);
        if (account) Object.assign(account, patch);
      }, true),
    deleteAccount: (id) =>
      run((db) => {
        db.accounts = db.accounts.filter((account) => account.id !== id);
        delete db.snapshots[id];
        db.searches = db.searches.filter((search) => search.accountId !== id);
      }, true),
    getSnapshot: (accountId) => run((db) => db.snapshots[accountId] ?? null, false),
    putSnapshot: (accountId, data) =>
      run((db) => {
        db.snapshots[accountId] = { data, updatedAt: new Date().toISOString() };
      }, true),
    addSearch: (record) =>
      run((db) => {
        db.searches.push(record);
        const mine = db.searches
          .filter((search) => search.accountId === record.accountId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const drop = new Set(mine.slice(MAX_SEARCHES_PER_ACCOUNT).map((search) => search.id));
        if (drop.size > 0) db.searches = db.searches.filter((search) => !drop.has(search.id));
      }, true),
    listSearches: (accountId, limit) =>
      run(
        (db) =>
          db.searches
            .filter((search) => search.accountId === accountId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, limit),
        false,
      ),
    listCardPhotos: () => run((db) => [...db.cardPhotos], false),
    addCardPhoto: (photo) =>
      run((db) => {
        db.cardPhotos.push(photo);
      }, true),
    deleteCardPhotosBefore: (cutoff) =>
      run((db) => {
        const before = db.cardPhotos.length;
        db.cardPhotos = db.cardPhotos.filter((photo) => photo.createdAt >= cutoff);
        return before - db.cardPhotos.length;
      }, true),
    listHudPhotos: () => run((db) => [...db.hudPhotos], false),
    addHudPhoto: (photo) =>
      run((db) => {
        db.hudPhotos.push(photo);
      }, true),
    deleteHudPhotos: (ids) =>
      run((db) => {
        const gone = new Set(ids);
        db.hudPhotos = db.hudPhotos.filter((photo) => !gone.has(photo.id));
      }, true),
    deleteExpired: (now, limit) =>
      run((db) => {
        const expired = db.accounts
          .filter((account) => new Date(account.expiresAt).getTime() <= now.getTime())
          .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
          .slice(0, limit)
          .map((account) => account.id);
        if (expired.length === 0) return 0;
        const gone = new Set(expired);
        db.accounts = db.accounts.filter((account) => !gone.has(account.id));
        for (const id of expired) delete db.snapshots[id];
        db.searches = db.searches.filter((search) => !gone.has(search.accountId));
        return expired.length;
      }, true),
  };
}
