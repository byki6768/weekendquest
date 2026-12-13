import { NextResponse, type NextRequest } from "next/server";
import { ensureHudPhotosSeeded } from "@/lib/server/cardPhotoJob";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import { getStore } from "@/lib/server/store";
import type { HudPhoto } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * Photos for the lobby level card, newest first (open to visitors too). Empty when no photo service is configured;
 * the card then keeps its drawn illustration.
 */
export async function GET(req: NextRequest) {
  if (!checkRateLimit(`hud-photos:${clientKey(req.headers)}`, 120, 10 * 60 * 1000)) {
    return NextResponse.json({ photos: [] }, { status: 429 });
  }
  const store = getStore();
  let photos: HudPhoto[] = [];
  try {
    photos = await store.listHudPhotos();
    await ensureHudPhotosSeeded(photos.length);
    photos = await store.listHudPhotos();
  } catch {
    // The lobby works without photos.
  }
  photos.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json(
    { photos: photos.map(({ sourceId, ...rest }) => (void sourceId, rest)) },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
  );
}
