import { type NextRequest } from "next/server";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import { errorResponse, maybeSweepExpired, retentionExpiry, sessionResponse, verifyPassword } from "@/lib/server/auth";
import { credentialsSchema, resolveId } from "@/lib/server/credentials";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** "ID: password" login for email and mobile-number accounts. Wrong ID and wrong password look the same. */
export async function POST(req: NextRequest) {
  const parsed = credentialsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorResponse("invalid_input", 400);
  const id = resolveId(parsed.data);
  if (!id) return errorResponse("invalid_credentials", 401);
  if (!checkRateLimit(`login:${clientKey(req.headers)}:${id.loginId}`, 8, 10 * 60 * 1000)) {
    return errorResponse("rate_limited", 429);
  }

  const store = getStore();
  const account = await store.findAccount(id.kind, id.loginId);
  const valid = account ? await verifyPassword(parsed.data.password, account.passwordHash) : false;
  if (!account || !valid) return errorResponse("invalid_credentials", 401);
  if (new Date(account.expiresAt).getTime() <= Date.now()) {
    await store.deleteAccount(account.id);
    return errorResponse("invalid_credentials", 401);
  }

  const now = new Date();
  const patch = { lastLoginAt: now.toISOString(), expiresAt: retentionExpiry(account.kind, new Date(account.createdAt), now).toISOString() };
  await store.updateAccount(account.id, patch);
  maybeSweepExpired();
  return sessionResponse(req, { ...account, ...patch });
}