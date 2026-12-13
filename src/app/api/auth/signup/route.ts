import { type NextRequest } from "next/server";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import { errorResponse, hashPassword, maybeSweepExpired, newAccount, sessionResponse } from "@/lib/server/auth";
import { credentialsSchema, resolveId } from "@/lib/server/credentials";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Email / mobile-number sign-up. No verification mail or SMS: the ID is only an ID. */
export async function POST(req: NextRequest) {
  if (!checkRateLimit(`signup:${clientKey(req.headers)}`, 20, 60 * 60 * 1000)) return errorResponse("rate_limited", 429);
  const parsed = credentialsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorResponse("invalid_input", 400);
  const id = resolveId(parsed.data);
  if (!id) return errorResponse(parsed.data.method === "email" ? "invalid_email" : "invalid_phone", 400);

  const store = getStore();
  if (await store.findAccount(id.kind, id.loginId)) return errorResponse("already_registered", 409);
  const account = newAccount(id.kind, id.loginId, id.display, await hashPassword(parsed.data.password));
  try {
    await store.createAccount(account);
  } catch (error) {
    if (error instanceof Error && error.message === "duplicate") return errorResponse("already_registered", 409);
    throw error;
  }
  maybeSweepExpired();
  return sessionResponse(req, account, 201);
}
