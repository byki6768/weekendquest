import { NextResponse, type NextRequest } from "next/server";
import { ensureCardPhotosSeeded } from "@/lib/server/cardPhotoJob";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import { getStore } from "@/lib/server/store";
import type { CardPhoto, CategoryId } from "@/lib/types";

export const dynamic = "force-dynamic";
// First-run seeding talks to Unsplash for seven cards.
export const maxDuration = 30;

/** What the browser needs: no internal ids or creation times beyond what is useful. */
type PublicCardPhoto = Omit<CardPhoto, "cardId" | "sourceId">;

function group(photos: CardPhoto[]): Partial<Record<CategoryId, PublicCardPhoto[]>> {
  const grouped: Partial<Record<CategoryId, PublicCardPhoto[]>> = {};
  for (const { cardId, sourceId, ...rest } of photos) {
    void sourceId;
    (grouped[cardId] ??= []).push(rest);
  }
  return grouped;
}

/**
 * Background photos for the lobby cards (shared pool, open to visitors too). Returns an empty object when no photo
 * service is configured, in which case the cards simply keep their pastel gradient.
 */
export async function GET(req: NextRequest) {
  if (!checkRateLimit(`card-photos:${clientKey(req.headers)}`, 120, 10 * 60 * 1000)) {
    return NextResponse.json({ photos: {} }, { status: 429 });
  }
  const store = getStore();
  let photos: CardPhoto[] = [];
  try {
    photos = await store.listCardPhotos();
    const counts: Record<string, number> = {};
    for (const photo of photos) counts[photo.cardId] = (counts[photo.cardId] ?? 0) + 1;
    await ensureCardPhotosSeeded(counts);
    photos = await store.listCardPhotos();
  } catch {
    // The lobby works without photos.
  }
  return NextResponse.json(
    { photos: group(photos) },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
  );
}
