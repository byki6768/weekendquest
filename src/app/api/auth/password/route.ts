import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/identity";
import { checkRateLimit } from "@/lib/server/rateLimit";
import { errorResponse, getAccountFromRequest, hashPassword, verifyPassword } from "@/lib/server/auth";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  currentPassword: z.string().max(MAX_PASSWORD),
  newPassword: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD),
});

/** Change the password of an email / mobile-number account. The current password must match. */
export async function POST(req: NextRequest) {
  const account = await getAccountFromRequest(req);
  if (!account) return errorResponse("unauthorized", 401);
  if (!account.passwordHash) return errorResponse("no_password", 400);
  if (!checkRateLimit(`pw:${account.id}`, 8, 10 * 60 * 1000)) return errorResponse("rate_limited", 429);

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorResponse("invalid_input", 400);
  if (!(await verifyPassword(parsed.data.currentPassword, account.passwordHash))) {
    return errorResponse("wrong_password", 403);
  }
  await getStore().updateAccount(account.id, { passwordHash: await hashPassword(parsed.data.newPassword) });
  return NextResponse.json({ ok: true });
}