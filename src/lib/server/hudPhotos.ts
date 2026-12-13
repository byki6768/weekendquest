import { SEASON_WORDS, kstDateKey, seasonFor } from "./cardPhotos";
import type { HudPhoto } from "@/lib/types";
import type { DataStore } from "./store/types";
import type { UnsplashCandidate } from "./unsplash";

/**
 * Level-card photos (the picture next to the quest level in the lobby).
 *  - First run: one photo per level theme (10 levels).
 *  - Then one new photo per day (the theme rotates through the 10 levels, flavoured with the current season).
 *  - At most 30 photos and none older than 30 days are kept; the oldest are removed first.
 *  - A failed day is simply skipped; the next daily run tries again.
 */
export const HUD_LEVELS = 10;
export const HUD_MAX_PHOTOS = 30;
export const HUD_MAX_AGE_DAYS = 30;
export const HUD_IMAGE_WIDTH = 400;
export const HUD_SEARCH_POOL_SIZE = 30;

/** Search subject for each level theme (English, stock-photo friendly). */
const LEVEL_SUBJECTS: Record<number, string[]> = {
  1: ["hiking trail sunrise", "picnic blanket meadow", "camping tent morning"],
  2: ["wandering old town street", "bicycle on quiet road", "train window countryside"],
  3: ["cozy desk planner coffee", "notebook and tea", "window seat reading"],
  4: ["forest trail signpost", "mountain path fog", "lake dock calm"],
  5: ["mountain viewpoint hiker", "coastal path sea view", "wooden cabin lake"],
  6: ["ranger cabin mountains", "campfire night stars", "river valley sunrise"],
  7: ["adventure cliff view", "kayak calm water", "hot air balloons sky"],
  8: ["polaroid travel memories", "friends sunset silhouette", "photo album vintage travel"],
  9: ["epic mountain peak sunrise", "northern lights landscape", "desert dunes golden hour"],
  10: ["summit flag mountain top", "sunrise above clouds", "lighthouse coast dramatic sky"],
};

export interface HudMaintenanceDeps {
  store: Pick<DataStore, "listHudPhotos" | "addHudPhoto" | "deleteHudPhotos">;
  search: (query: string) => Promise<UnsplashCandidate[] | "error">;
  onUsed?: (candidate: UnsplashCandidate) => void;
  now?: Date;
  random?: () => number;
  /** Seeding mode: only make sure the pool has at least one photo per level; no daily photo. */
  topUpOnly?: boolean;
}

export interface HudMaintenanceResult {
  deleted: number;
  added: number;
  /** Set when a photo could not be created this time (it simply tries again at the next run). */
  skipped: string[];
}

function pickOne<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

async function addOnePhoto(
  level: number,
  usedSourceIds: Set<string>,
  deps: HudMaintenanceDeps,
  now: Date,
  random: () => number,
): Promise<HudPhoto> {
  const subject = pickOne(LEVEL_SUBJECTS[level], random);
  const seasonWord = pickOne(SEASON_WORDS[seasonFor(now)], random);
  const fresh = (list: UnsplashCandidate[]) => list.filter((candidate) => !usedSourceIds.has(candidate.sourceId));
  let candidates = await deps.search(`${subject} ${seasonWord}`);
  if (candidates === "error") throw new Error("photo service error");
  let usable = fresh(candidates);
  if (usable.length === 0) {
    candidates = await deps.search(subject);
    if (candidates === "error") throw new Error("photo service error");
    usable = fresh(candidates);
  }
  if (usable.length === 0) throw new Error("no unused photo found");
  const candidate = usable[Math.min(usable.length - 1, Math.floor(random() * usable.length))];
  const photo: HudPhoto = {
    id: `lv${level}-${candidate.sourceId}`,
    level,
    sourceId: candidate.sourceId,
    url: candidate.url,
    avgColor: candidate.avgColor,
    alt: candidate.alt,
    photographerName: candidate.photographerName,
    photographerUrl: candidate.photographerUrl,
    providerUrl: candidate.providerUrl,
    createdAt: now.toISOString(),
  };
  await deps.store.addHudPhoto(photo);
  deps.onUsed?.(candidate);
  return photo;
}

/** Day number used to rotate the daily theme through the levels (changes at midnight Korean time). */
function dayNumber(now: Date): number {
  return Math.floor((now.getTime() + 9 * 60 * 60 * 1000) / (24 * 60 * 60 * 1000));
}

/**
 * One maintenance run: drop photos older than 30 days, make sure every level theme has a photo while the pool is still
 * small, add the daily photo, then trim the pool to the newest 30.
 */
export async function runHudPhotoMaintenance(deps: HudMaintenanceDeps): Promise<HudMaintenanceResult> {
  const now = deps.now ?? new Date();
  const random = deps.random ?? Math.random;
  const result: HudMaintenanceResult = { deleted: 0, added: 0, skipped: [] };
  let photos = await deps.store.listHudPhotos();

  if (!deps.topUpOnly) {
    const cutoff = now.getTime() - HUD_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
    const old = photos.filter((photo) => new Date(photo.createdAt).getTime() < cutoff).map((photo) => photo.id);
    if (old.length > 0) {
      try {
        await deps.store.deleteHudPhotos(old);
        result.deleted += old.length;
        photos = photos.filter((photo) => !old.includes(photo.id));
      } catch {
        // Retried by the next run.
      }
    }
  }

  const used = new Set(photos.map((photo) => photo.sourceId));

  // First run (or a pool that shrank below one photo per level): one photo for each level theme that has none yet.
  if (photos.length < HUD_LEVELS) {
    const have = new Set(photos.map((photo) => photo.level));
    for (let level = 1; level <= HUD_LEVELS && photos.length < HUD_LEVELS; level += 1) {
      if (have.has(level)) continue;
      try {
        const photo = await addOnePhoto(level, used, deps, now, random);
        photos.push(photo);
        used.add(photo.sourceId);
        result.added += 1;
      } catch (error) {
        result.skipped.push(`level ${level}: ${error instanceof Error ? error.message : "failed"}`);
      }
    }
  }

  // Daily photo (not in seeding mode, and only if today has none yet).
  if (!deps.topUpOnly) {
    const today = kstDateKey(now);
    if (!photos.some((photo) => kstDateKey(new Date(photo.createdAt)) === today)) {
      const level = (dayNumber(now) % HUD_LEVELS) + 1;
      try {
        const photo = await addOnePhoto(level, used, deps, now, random);
        photos.push(photo);
        result.added += 1;
      } catch (error) {
        result.skipped.push(`daily: ${error instanceof Error ? error.message : "failed"}`);
      }
    }

    // Keep at most 30 photos: the oldest go first.
    if (photos.length > HUD_MAX_PHOTOS) {
      const oldest = [...photos]
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .slice(0, photos.length - HUD_MAX_PHOTOS)
        .map((photo) => photo.id);
      try {
        await deps.store.deleteHudPhotos(oldest);
        result.deleted += oldest.length;
      } catch {
        // Retried by the next run.
      }
    }
  }
  return result;
}
