import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, getAccountFromRequest } from "@/lib/server/auth";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const MAX_BYTES = 400_000;

/** The signed-in user's saved progress (XP, badges, stamps, saved quests, preferences). */
export async function GET(req: NextRequest) {
  const account = await getAccountFromRequest(req);
  if (!account) return errorResponse("unauthorized", 401);
  const snapshot = await getStore().getSnapshot(account.id);
  return NextResponse.json({ snapshot: snapshot?.data ?? null, updatedAt: snapshot?.updatedAt ?? null });
}

export async function PUT(req: NextRequest) {
  const account = await getAccountFromRequest(req);
  if (!account) return errorResponse("unauthorized", 401);
  const text = await req.text();
  if (text.length > MAX_BYTES) return errorResponse("too_large", 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return errorResponse("invalid_input", 400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return errorResponse("invalid_input", 400);
  await getStore().putSnapshot(account.id, body);
  return NextResponse.json({ ok: true });
}