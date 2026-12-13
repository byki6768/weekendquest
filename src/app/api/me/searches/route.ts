import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, getAccountFromRequest } from "@/lib/server/auth";
import { questSchema } from "@/lib/schemas";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  category: z.string().max(40),
  timeframe: z.enum(["ai", "fri", "sat", "sun", "weekend", "fri_sun"]),
  energy: z.number().int().min(0).max(100),
  source: z.enum(["gemini", "mock"]),
  quests: z.array(questSchema).min(1).max(12),
});

/** The user's search history: every set of suggestions they generated. */
export async function GET(req: NextRequest) {
  const account = await getAccountFromRequest(req);
  if (!account) return errorResponse("unauthorized", 401);
  const searches = await getStore().listSearches(account.id, 30);
  return NextResponse.json({ searches });
}

export async function POST(req: NextRequest) {
  const account = await getAccountFromRequest(req);
  if (!account) return errorResponse("unauthorized", 401);
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorResponse("invalid_input", 400);
  await getStore().addSearch({
    id: crypto.randomUUID(),
    accountId: account.id,
    createdAt: new Date().toISOString(),
    ...parsed.data,
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}