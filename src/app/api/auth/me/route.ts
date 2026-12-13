import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, getAccountFromRequest, toSessionInfo } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const account = await getAccountFromRequest(req);
  if (!account) return errorResponse("unauthorized", 401);
  return NextResponse.json({ session: toSessionInfo(account) });
}