import type { CardPhoto, CategoryId } from "@/lib/types";
import type { DataStore } from "./store/types";
import type { UnsplashCandidate } from "./unsplash";

/**
 * Lobby card background photos.
 *  - Every card keeps a pool of Unsplash photos in the database (shared by all users).
 *  - First run: each card gets INITIAL_PHOTOS_PER_CARD photos.
 *  - Then once a day (any time of day, see vercel.json) each card gets ONE new photo that fits the current season.
 *  - Photos older than MAX_AGE_DAYS are removed, so the pool follows the seasons.
 *  - A failed card/day is simply skipped; the next daily run tries again (and tops the pool up if it ran short).
 */
export const CARD_IDS: readonly CategoryId[] = ["aiChoice", "hobby", "friends", "movie", "domestic", "overseas", "cafe"];
export const INITIAL_PHOTOS_PER_CARD = 5;
export const MAX_AGE_DAYS = 30;
/** Candidates requested per search; more candidates = more chance to find an unused photo. */
const SEARCH_POOL_SIZE = 30;
/** Cards are small, so a modest width keeps the photos light. */
const IMAGE_WIDTH = 800;

/** Search subjects per card (English, stock-photo friendly). The season words below are added to them. */
const CARD_SUBJECTS: Record<CategoryId, string[]> = {
  aiChoice: ["colorful sky", "hot air balloon", "adventure road", "starry night", "rainbow landscape"],
  hobby: ["pottery workshop", "painting art studio", "gardening hobby", "handmade craft", "playing guitar at home"],
  friends: ["friends laughing outdoors", "picnic with friends", "friends walking city", "friends sharing food", "friends cheering"],
  movie: ["cozy movie night", "popcorn and blanket", "home cinema projector", "reading on sofa", "tea on couch"],
  domestic: ["countryside road trip", "mountain trail hiking", "coastal village", "scenic train window", "quiet lake"],
  overseas: ["airplane window view", "old european street", "tropical beach travel", "city skyline travel", "backpacker landscape"],
  cafe: ["coffee shop interior", "latte art", "cozy cafe window", "pour over coffee", "bakery and coffee"],
};

export const SEASON_WORDS = {
  spring: ["spring blossom", "fresh green", "spring flowers"],
  summer: ["summer sunshine", "summer sea", "bright summer"],
  autumn: ["autumn leaves", "golden autumn", "fall colors"],
  winter: ["winter snow", "cozy winter", "winter light"],
} as const;

export type Season = keyof typeof SEASON_WORDS;

/** Calendar date in Korea (UTC+9), e.g. "2026-12-14". The "one photo per day" rule uses this day. */
export function kstDateKey(date: Date): string {
  return new Date(date.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function seasonFor(date: Date): Season {
  const month = new Date(date.getTime() + 9 * 60 * 60 * 1000).getUTCMonth() + 1;
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

export interface MaintenanceDeps {
  store: Pick<DataStore, "listCardPhotos" | "addCardPhoto" | "deleteCardPhotosBefore">;
  /** Returns candidates for a search phrase, or "error" when the photo service failed. */
  search: (query: string) => Promise<UnsplashCandidate[] | "error">;
  /** Called for every photo that was added (Unsplash asks to be told when a photo is used). */
  onUsed?: (candidate: UnsplashCandidate) => void;
  now?: Date;
  random?: () => number;
  /** Seeding mode: only fill pools that are below the initial size; no daily addition, no deletion. */
  topUpOnly?: boolean;
}

export interface MaintenanceResult {
  deleted: number;
  added: Partial<Record<CategoryId, number>>;
  /** Cards that could not be handled this time (they simply try again at the next run). */
  skipped: Partial<Record<CategoryId, string>>;
}

function pickOne<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

/** Adds up to `count` new photos for one card. Throws when nothing could be found. */
async function addPhotosForCard(
  cardId: CategoryId,
  count: number,
  existing: CardPhoto[],
  deps: MaintenanceDeps,
  now: Date,
  random: () => number,
): Promise<number> {
  const subject = pickOne(CARD_SUBJECTS[cardId], random);
  const seasonWord = pickOne(SEASON_WORDS[seasonFor(now)], random);
  // Season-flavoured search first; if that finds nothing usable, the plain subject.
  let candidates = await deps.search(`${subject} ${seasonWord}`);
  const used = new Set(existing.map((photo) => photo.sourceId));
  const fresh = (list: UnsplashCandidate[] | "error") =>
    list === "error" ? [] : list.filter((candidate) => !used.has(candidate.sourceId));
  let usable = fresh(candidates);
  if (usable.length === 0 && candidates !== "error") {
    candidates = await deps.search(subject);
    usable = fresh(candidates);
  }
  if (candidates === "error") throw new Error("photo service error");
  if (usable.length === 0) throw new Error("no unused photo found");

  let added = 0;
  while (added < count && usable.length > 0) {
    const index = Math.min(usable.length - 1, Math.floor(random() * usable.length));
    const [candidate] = usable.splice(index, 1);
    await deps.store.addCardPhoto({
      id: `${cardId}-${candidate.sourceId}`,
      cardId,
      sourceId: candidate.sourceId,
      url: candidate.url,
      avgColor: candidate.avgColor,
      alt: candidate.alt,
      photographerName: candidate.photographerName,
      photographerUrl: candidate.photographerUrl,
      providerUrl: candidate.providerUrl,
      createdAt: now.toISOString(),
    });
    deps.onUsed?.(candidate);
    added += 1;
  }
  return added;
}

/**
 * One maintenance run: drop photos older than 30 days, fill pools below 5 photos, and add the daily photo of every
 * card that has not received one today. Each card is independent: a failure only skips that card.
 */
export async function runCardPhotoMaintenance(deps: MaintenanceDeps): Promise<MaintenanceResult> {
  const now = deps.now ?? new Date();
  const random = deps.random ?? Math.random;
  const result: MaintenanceResult = { deleted: 0, added: {}, skipped: {} };

  if (!deps.topUpOnly) {
    const cutoff = new Date(now.getTime() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000).toISOString();
    try {
      result.deleted = await deps.store.deleteCardPhotosBefore(cutoff);
    } catch {
      // Cleanup is retried on the next run.
    }
  }

  const all = await deps.store.listCardPhotos();
  const today = kstDateKey(now);
  for (const cardId of CARD_IDS) {
    const mine = all.filter((photo) => photo.cardId === cardId);
    let wanted = 0;
    if (mine.length < INITIAL_PHOTOS_PER_CARD) wanted = INITIAL_PHOTOS_PER_CARD - mine.length;
    else if (!deps.topUpOnly && !mine.some((photo) => kstDateKey(new Date(photo.createdAt)) === today)) wanted = 1;
    if (wanted === 0) continue;
    try {
      const added = await addPhotosForCard(cardId, wanted, mine, deps, now, random);
      result.added[cardId] = added;
    } catch (error) {
      result.skipped[cardId] = error instanceof Error ? error.message : "failed";
    }
  }
  return result;
}

export { IMAGE_WIDTH, SEARCH_POOL_SIZE };
