import { NextResponse, type NextRequest } from "next/server";
import { isCardPhotoSourceConfigured, runCardPhotoJob, runHudPhotoJob } from "@/lib/server/cardPhotoJob";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Daily photo job for the lobby: (1) card backgrounds: removes photos older than 30 days, fills pools below 5 photos and
 * adds one new seasonal photo per card; (2) level card: adds the daily photo and keeps at most 30 photos / 30 days.
 * Anything that fails today is skipped; tomorrow's run simply tries again.
 * Vercel Cron calls this with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret ? req.headers.get("authorization") !== `Bearer ${secret}` : process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!isCardPhotoSourceConfigured()) return NextResponse.json({ skipped: "UNSPLASH_ACCESS_KEY is not set" });
  // Never fail loudly: the next daily run retries. The two jobs are independent.
  const message = (error: unknown) => (error instanceof Error ? error.message : "failed");
  const cards = await runCardPhotoJob().catch((error) => ({ skipped: message(error) }));
  const hud = await runHudPhotoJob().catch((error) => ({ skipped: message(error) }));
  return NextResponse.json({ cards, hud });
}
