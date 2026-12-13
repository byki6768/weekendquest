import { NextResponse, type NextRequest } from "next/server";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/**
 * Removes expired accounts (guests after 72 h, members after 100 days without a login) in small batches.
 * Vercel Cron calls this daily with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret ? req.headers.get("authorization") !== `Bearer ${secret}` : process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const store = getStore();
  let removed = 0;
  for (let batch = 0; batch < 10; batch += 1) {
    const count = await store.deleteExpired(new Date(), 50);
    removed += count;
    if (count < 50) break;
  }
  return NextResponse.json({ removed, store: store.name });
}