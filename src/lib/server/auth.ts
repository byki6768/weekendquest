import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { NextResponse, type NextRequest } from "next/server";
import {
  GUEST_RETENTION_HOURS,
  MEMBER_RETENTION_DAYS,
  type AccountKind,
  type SessionInfo,
} from "@/lib/identity";
import { getStore, type Account } from "./store";

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export const SESSION_COOKIE = "wq_session";

// ---------- passwords (scrypt, per-user salt). The plain password is never stored or logged. ----------

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await scrypt(password, Buffer.from(salt, "base64url"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// ---------- signed session cookie ----------

let generatedSecret: string | null = null;

function secret(): string {
  const configured = process.env.SESSION_SECRET;
  if (configured && configured.length >= 16) return configured;
  // No SESSION_SECRET: stay usable. Sessions then last only as long as this server process (set the variable on Vercel).
  generatedSecret ??= randomBytes(32).toString("hex");
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    console.warn("[auth] SESSION_SECRET is not set; using a temporary secret (sessions reset on restart).");
  }
  return generatedSecret;
}

interface SessionPayload {
  aid: string;
  exp: number;
}

function sign(body: string): string {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

export function createSessionToken(accountId: string, expiresAt: Date): string {
  const payload: SessionPayload = { aid: accountId, exp: expiresAt.getTime() };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function readSessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

/** Resolves the signed-in account for a request, or null (also deleting accounts whose data has expired). */
export async function getAccountFromRequest(req: NextRequest): Promise<Account | null> {
  const payload = readSessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  const store = getStore();
  const account = await store.getAccount(payload.aid);
  if (!account) return null;
  if (new Date(account.expiresAt).getTime() <= Date.now()) {
    await store.deleteAccount(account.id);
    return null;
  }
  return account;
}

export function toSessionInfo(account: Account): SessionInfo {
  return { kind: account.kind, id: account.id, label: account.display, expiresAt: account.expiresAt };
}

/** Retention rule: guests keep data 72 h from creation; members 100 days from their last login. */
export function retentionExpiry(kind: AccountKind, createdAt: Date, now: Date): Date {
  if (kind === "guest") return new Date(createdAt.getTime() + GUEST_RETENTION_HOURS * 3_600_000);
  return new Date(now.getTime() + MEMBER_RETENTION_DAYS * 86_400_000);
}

/** JSON response that also sets the session cookie. The cookie never outlives the data it protects. */
export function sessionResponse(req: NextRequest, account: Account, status = 200): NextResponse {
  const expires = new Date(account.expiresAt);
  const maxAge = Math.max(60, Math.min(30 * 86_400, Math.floor((expires.getTime() - Date.now()) / 1000)));
  const response = NextResponse.json({ session: toSessionInfo(account) }, { status });
  response.cookies.set(SESSION_COOKIE, createSessionToken(account.id, new Date(Date.now() + maxAge * 1000)), {
    httpOnly: true,
    sameSite: "lax",
    secure: (req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "")) === "https",
    path: "/",
    maxAge,
  });
  return response;
}

export function clearSessionResponse(): NextResponse {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}

export function errorResponse(code: string, status: number): NextResponse {
  return NextResponse.json({ error: code }, { status });
}

/** Sequentially removes a few expired accounts now and then, so cleanup keeps happening even without the cron job. */
export function maybeSweepExpired(): void {
  if (Math.random() > 0.05) return;
  void getStore()
    .deleteExpired(new Date(), 20)
    .catch(() => undefined);
}

export function newAccount(kind: AccountKind, loginId: string, display: string, passwordHash: string | null): Account {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    kind,
    loginId,
    display,
    passwordHash,
    createdAt: now.toISOString(),
    lastLoginAt: now.toISOString(),
    expiresAt: retentionExpiry(kind, now, now).toISOString(),
  };
}
