import { type NextRequest } from "next/server";
import { getAuth } from "firebase-admin/auth";
import { z } from "zod";
import { normalizeEmail } from "@/lib/identity";
import { getAdminApp, isAdminConfigured } from "@/lib/server/firebaseAdmin";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import { errorResponse, maybeSweepExpired, newAccount, retentionExpiry, sessionResponse } from "@/lib/server/auth";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const bodySchema = z.union([
  z.object({ idToken: z.string().min(20).max(4096) }),
  z.object({ mockEmail: z.string().max(254) }),
]);

/**
 * Verifies the Firebase ID token created by "Sign in with Google" (signature, audience, expiry) and returns the
 * Google-verified email. Only the Google provider with a verified email is accepted.
 */
async function verifyGoogleIdToken(idToken: string): Promise<string | null> {
  try {
    const decoded = await getAuth(getAdminApp()).verifyIdToken(idToken);
    if (decoded.firebase?.sign_in_provider !== "google.com") return null;
    if (!decoded.email || decoded.email_verified !== true) return null;
    return normalizeEmail(decoded.email);
  } catch {
    return null;
  }
}

function isLocalRequest(req: NextRequest): boolean {
  const host = (req.headers.get("host") ?? "").split(":")[0];
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

/**
 * Google login: the Google-verified email is the account ID. Without the Firebase web key the route offers a demo
 * mode, only for localhost, so the whole flow can be reviewed before the real Google project exists.
 */
export async function POST(req: NextRequest) {
  if (!checkRateLimit(`google:${clientKey(req.headers)}`, 40, 60 * 60 * 1000)) return errorResponse("rate_limited", 429);
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorResponse("invalid_input", 400);

  const webKeySet = Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY);
  let email: string | null = null;
  if ("idToken" in parsed.data) {
    if (!isAdminConfigured()) return errorResponse("google_not_configured", 503);
    email = await verifyGoogleIdToken(parsed.data.idToken);
    if (!email) return errorResponse("google_unverified", 401);
  } else {
    if (webKeySet || !isLocalRequest(req)) return errorResponse("google_not_configured", 503);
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