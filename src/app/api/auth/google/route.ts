import { type NextRequest } from "next/server";
import { z } from "zod";
import { normalizeEmail } from "@/lib/identity";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import { errorResponse, maybeSweepExpired, newAccount, retentionExpiry, sessionResponse } from "@/lib/server/auth";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const bodySchema = z.union([
  z.object({ accessToken: z.string().min(20).max(4096) }),
  z.object({ mockEmail: z.string().max(254) }),
]);

interface TokenInfo {
  aud?: string;
  azp?: string;
  email?: string;
  email_verified?: string | boolean;
}

/**
 * Verifies the access token Google issued to OUR OAuth client ("Sign in with Google" popup) and returns the
 * Google-verified email. A token minted for another app is rejected (audience check).
 */
async function verifyGoogleAccessToken(accessToken: string, clientId: string): Promise<string | null> {
  const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`, {
    cache: "no-store",
  });
  if (!response.ok) return null;
  const info = (await response.json()) as TokenInfo;
  if (info.aud !== clientId && info.azp !== clientId) return null;
  if (!info.email || (info.email_verified !== true && info.email_verified !== "true")) return null;
  return normalizeEmail(info.email);
}

function isLocalRequest(req: NextRequest): boolean {
  const host = (req.headers.get("host") ?? "").split(":")[0];
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

/**
 * Google login: the Google-verified email is the account ID. Without NEXT_PUBLIC_GOOGLE_CLIENT_ID the route offers a demo
 * mode, only for localhost, so the whole flow can be reviewed before the real Google project exists.
 */
export async function POST(req: NextRequest) {
  if (!checkRateLimit(`google:${clientKey(req.headers)}`, 40, 60 * 60 * 1000)) return errorResponse("rate_limited", 429);
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorResponse("invalid_input", 400);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  let email: string | null = null;
  if ("accessToken" in parsed.data) {
    if (!clientId) return errorResponse("google_not_configured", 503);
    email = await verifyGoogleAccessToken(parsed.data.accessToken, clientId);
    if (!email) return errorResponse("google_unverified", 401);
  } else {
    if (clientId || !isLocalRequest(req)) return errorResponse("google_not_configured", 503);
    email = normalizeEmail(parsed.data.mockEmail);
    if (!email) return errorResponse("invalid_email", 400);
  }

  const store = getStore();
  let account = await store.findAccount("google", email);
  const now = new Date();
  if (account && new Date(account.expiresAt).getTime() <= now.getTime()) {
    await store.deleteAccount(account.id);
    account = null;
  }
  if (account) {
    const patch = { lastLoginAt: now.toISOString(), expiresAt: retentionExpiry("google", new Date(account.createdAt), now).toISOString() };
    await store.updateAccount(account.id, patch);
    account = { ...account, ...patch };
  } else {
    account = newAccount("google", email, email, null);
    await store.createAccount(account);
  }
  maybeSweepExpired();
  return sessionResponse(req, account);
}