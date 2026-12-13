import { createHash } from "node:crypto";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import type { AccountKind } from "@/lib/identity";
import { getAdminApp } from "../firebaseAdmin";
import { MAX_SEARCHES_PER_ACCOUNT, type Account, type DataStore, type SearchRecord, type StoredSnapshot } from "./types";

/**
 * Firestore layout (only the server touches it, through the Admin SDK; client access is denied by firestore.rules):
 *   wq_accounts/{accountId}                    account fields
 *   wq_accounts/{accountId}/data/snapshot      { json, updatedAt }   (game progress)
 *   wq_accounts/{accountId}/searches/{id}      search history (quests stored as a JSON string)
 *   wq_logins/{sha256(kind + loginId)}         { accountId }         (unique-ID guard)
 */
const ACCOUNTS = "wq_accounts";
const LOGINS = "wq_logins";

function loginKey(kind: AccountKind, loginId: string): string {
  return createHash("sha256").update(`${kind}\n${loginId}`).digest("hex");
}

let cached: Firestore | null = null;
function database(): Firestore {
  if (!cached) {
    cached = getFirestore(getAdminApp());
    cached.settings({ ignoreUndefinedProperties: true });
  }
  return cached;
}

export function createFirestoreStore(): DataStore {
  const accountRef = (id: string) => database().collection(ACCOUNTS).doc(id);
  const toAccount = (id: string, data: FirebaseFirestore.DocumentData): Account => ({ ...(data as Omit<Account, "id">), id });

  async function removeAccount(account: Account): Promise<void> {
    const db = database();
    await db.collection(LOGINS).doc(loginKey(account.kind, account.loginId)).delete();
    await db.recursiveDelete(accountRef(account.id));
  }

  return {
    name: "firestore",
    async findAccount(kind, loginId) {
      const login = await database().collection(LOGINS).doc(loginKey(kind, loginId)).get();
      if (!login.exists) return null;
      const snap = await accountRef(login.data()?.accountId as string).get();
      return snap.exists ? toAccount(snap.id, snap.data() ?? {}) : null;
    },
    async getAccount(id) {
      const snap = await accountRef(id).get();
      return snap.exists ? toAccount(snap.id, snap.data() ?? {}) : null;
    },
    async createAccount(account) {
      const db = database();
      const loginRef = db.collection(LOGINS).doc(loginKey(account.kind, account.loginId));
      const { id, ...fields } = account;
      await db.runTransaction(async (transaction) => {
        if ((await transaction.get(loginRef)).exists) throw new Error("duplicate");
        transaction.set(loginRef, { accountId: id });
        transaction.set(accountRef(id), fields);
      });
    },
    async updateAccount(id, patch) {
      await accountRef(id).update(patch);
    },
    async deleteAccount(id) {
      const account = await this.getAccount(id);
      if (account) await removeAccount(account);
      else await database().recursiveDelete(accountRef(id));
    },
    async getSnapshot(accountId): Promise<StoredSnapshot | null> {
      const snap = await accountRef(accountId).collection("data").doc("snapshot").get();
      if (!snap.exists) return null;
      const { json, updatedAt } = snap.data() as { json: string; updatedAt: string };
      try {
        return { data: JSON.parse(json), updatedAt };
      } catch {
        return null;
      }
    },
    async putSnapshot(accountId, data) {
      await accountRef(accountId)
        .collection("data")
        .doc("snapshot")
        .set({ json: JSON.stringify(data), updatedAt: new Date().toISOString() });
    },
    async addSearch(record) {
      const searches = accountRef(record.accountId).collection("searches");
      const { id, accountId, quests, ...rest } = record;
      void accountId;
      await searches.doc(id).set({ ...rest, quests: JSON.stringify(quests) });
      const extra = await searches.orderBy("createdAt", "desc").offset(MAX_SEARCHES_PER_ACCOUNT).limit(50).get();
      await Promise.all(extra.docs.map((doc) => doc.ref.delete()));
    },
    async listSearches(accountId, limit) {
      const result = await accountRef(accountId).collection("searches").orderBy("createdAt", "desc").limit(limit).get();
      return result.docs.map((doc) => {
        const data = doc.data();
        let quests: SearchRecord["quests"] = [];
        try {
          quests = JSON.parse(data.quests as string);
        } catch {
          quests = [];
        }
        return { ...(data as Omit<SearchRecord, "id" | "accountId" | "quests">), id: doc.id, accountId, quests };
      });
    },
    async deleteExpired(now, limit) {
      const expired = await database()
        .collection(ACCOUNTS)
        .where("expiresAt", "<=", now.toISOString())
        .orderBy("expiresAt")
        .limit(limit)
        .get();
      for (const doc of expired.docs) await removeAccount(toAccount(doc.id, doc.data()));
      return expired.size;
    },
  };
}