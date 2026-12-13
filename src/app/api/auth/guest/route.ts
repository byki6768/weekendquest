import { type NextRequest } from "next/server";
import { z } from "zod";
import { guestLoginId, normalizeNickname } from "@/lib/identity";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import { errorResponse, maybeSweepExpired, newAccount, sessionResponse } from "@/lib/server/auth";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ nickname: z.string().max(60) });

/**
 * Guest start. The nickname is the guest's ID: using a nickname that is already taken (and still alive) resumes that
 * guest. Guest data is kept for 72 hours after the nickname was first created, then removed.
 */
export async function POST(req: NextRequest) {
  if (!checkRateLimit(`guest:${clientKey(req.headers)}`, 60, 60 * 60 * 1000)) return errorResponse("rate_limited", 429);
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorResponse("invalid_input", 400);
  const nickname = normalizeNickname(parsed.data.nickname);
  if (!nickname) return errorResponse("invalid_nickname", 400);

  const store = getStore();
  const loginId = guestLoginId(nickname);
  let account = await store.findAccount("guest", loginId);
  if (account && new Date(account.expiresAt).getTime() <= Date.now()) {
    await store.deleteAccount(account.id);
    account = null;
  }
  if (account) {
    const lastLoginAt = new Date().toISOString();
    await store.updateAccount(account.id, { lastLoginAt });
    account = { ...account, lastLoginAt };
  } else {
    account = newAccount("guest", loginId, nickname, null);
    await store.createAccount(account);
  }
  maybeSweepExpired();
  return sessionResponse(req, account);
}