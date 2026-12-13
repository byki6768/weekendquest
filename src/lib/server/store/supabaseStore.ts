import type { AccountKind } from "@/lib/identity";
import {
  MAX_SEARCHES_PER_ACCOUNT,
  type Account,
  type DataStore,
  type SearchRecord,
  type StoredSnapshot,
} from "./types";

interface AccountRow {
  id: string;
  kind: AccountKind;
  login_id: string;
  display: string;
  password_hash: string | null;
  created_at: string;
  last_login_at: string;
  expires_at: string;
}

interface SearchRow {
  id: string;
  account_id: string;
  created_at: string;
  category: string;
  timeframe: SearchRecord["timeframe"];
  energy: number;
  source: SearchRecord["source"];
  quests: SearchRecord["quests"];
}

const toAccount = (row: AccountRow): Account => ({
  id: row.id,
  kind: row.kind,
  loginId: row.login_id,
  display: row.display,
  passwordHash: row.password_hash,
  createdAt: row.created_at,
  lastLoginAt: row.last_login_at,
  expiresAt: row.expires_at,
});

const toSearch = (row: SearchRow): SearchRecord => ({
  id: row.id,
  accountId: row.account_id,
  createdAt: row.created_at,
  category: row.category,
  timeframe: row.timeframe,
  energy: row.energy,
  source: row.source,
  quests: row.quests,
});

/**
 * Supabase store over the PostgREST API using the server-only service-role key (RLS stays on with no policies, so
 * nothing is reachable from the browser). Tables: see `supabase/migrations/0001_accounts.sql`.
 */
export function createSupabaseStore(url: string, serviceKey: string): DataStore {
  const base = `${url.replace(/\/$/, "")}/rest/v1`;
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  async function request<T>(pathAndQuery: string, init: RequestInit & { prefer?: string } = {}): Promise<T> {
    const { prefer, ...rest } = init;
    const response = await fetch(`${base}/${pathAndQuery}`, {
      ...rest,
      headers: { ...headers, ...(prefer ? { Prefer: prefer } : {}), ...(rest.headers ?? {}) },
      cache: "no-store",
    });
    if (!response.ok) {
      const text = await response.text();
      if (response.status === 409) throw new Error("duplicate");
      throw new Error(`Supabase ${response.status}: ${text.slice(0, 200)}`);
    }
    const text = await response.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  const eq = (value: string) => `eq.${encodeURIComponent(value)}`;

  return {
    name: "supabase",
    async findAccount(kind, loginId) {
      const rows = await request<AccountRow[]>(`wq_accounts?kind=${eq(kind)}&login_id=${eq(loginId)}&select=*&limit=1`);
      return rows[0] ? toAccount(rows[0]) : null;
    },
    async getAccount(id) {
      const rows = await request<AccountRow[]>(`wq_accounts?id=${eq(id)}&select=*&limit=1`);
      return rows[0] ? toAccount(rows[0]) : null;
    },
    async createAccount(account) {
      const row: AccountRow = {
        id: account.id,
        kind: account.kind,
        login_id: account.loginId,
        display: account.display,
        password_hash: account.passwordHash,
        created_at: account.createdAt,
        last_login_at: account.lastLoginAt,
        expires_at: account.expiresAt,
      };
      await request("wq_accounts", { method: "POST", body: JSON.stringify(row), prefer: "return=minimal" });
    },
    async updateAccount(id, patch) {
      const body: Record<string, unknown> = {};
      if (patch.passwordHash !== undefined) body.password_hash = patch.passwordHash;
      if (patch.lastLoginAt !== undefined) body.last_login_at = patch.lastLoginAt;
      if (patch.expiresAt !== undefined) body.expires_at = patch.expiresAt;
      if (patch.display !== undefined) body.display = patch.display;
      await request(`wq_accounts?id=${eq(id)}`, { method: "PATCH", body: JSON.stringify(body), prefer: "return=minimal" });
    },
    async deleteAccount(id) {
      // Snapshots and searches go away through ON DELETE CASCADE.
      await request(`wq_accounts?id=${eq(id)}`, { method: "DELETE", prefer: "return=minimal" });
    },
    async getSnapshot(accountId) {
      const rows = await request<Array<{ data: unknown; updated_at: string }>>(
        `wq_snapshots?account_id=${eq(accountId)}&select=data,updated_at&limit=1`,
      );
      return rows[0] ? ({ data: rows[0].data, updatedAt: rows[0].updated_at } satisfies StoredSnapshot) : null;
    },
    async putSnapshot(accountId, data) {
      await request("wq_snapshots?on_conflict=account_id", {
        method: "POST",
        body: JSON.stringify({ account_id: accountId, data, updated_at: new Date().toISOString() }),
        prefer: "resolution=merge-duplicates,return=minimal",
      });
    },
    async addSearch(record) {
      const row: SearchRow = {
        id: record.id,
        account_id: record.accountId,
        created_at: record.createdAt,
        category: record.category,
        timeframe: record.timeframe,
        energy: record.energy,
        source: record.source,
        quests: record.quests,
      };
      await request("wq_searches", { method: "POST", body: JSON.stringify(row), prefer: "return=minimal" });
      const old = await request<Array<{ id: string }>>(
        `wq_searches?account_id=${eq(record.accountId)}&select=id&order=created_at.desc&offset=${MAX_SEARCHES_PER_ACCOUNT}&limit=50`,
      );
      if (old.length > 0) {
        const ids = old.map((item) => item.id).join(",");
        await request(`wq_searches?id=in.(${ids})`, { method: "DELETE", prefer: "return=minimal" });
      }
    },
    async listSearches(accountId, limit) {
      const rows = await request<SearchRow[]>(
        `wq_searches?account_id=${eq(accountId)}&select=*&order=created_at.desc&limit=${limit}`,
      );
      return rows.map(toSearch);
    },
    async deleteExpired(now, limit) {
      const rows = await request<Array<{ id: string }>>(
        `wq_accounts?expires_at=lte.${encodeURIComponent(now.toISOString())}&select=id&order=expires_at.asc&limit=${limit}`,
      );
      if (rows.length === 0) return 0;
      const ids = rows.map((row) => row.id).join(",");
      await request(`wq_accounts?id=in.(${ids})`, { method: "DELETE", prefer: "return=minimal" });
      return rows.length;
    },
  };
}
