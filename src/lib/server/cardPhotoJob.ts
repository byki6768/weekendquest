import { CARD_IDS, IMAGE_WIDTH, INITIAL_PHOTOS_PER_CARD, SEARCH_POOL_SIZE, runCardPhotoMaintenance } from "./cardPhotos";
import type { MaintenanceResult } from "./cardPhotos";
import {
  HUD_IMAGE_WIDTH,
  HUD_LEVELS,
  HUD_SEARCH_POOL_SIZE,
  runHudPhotoMaintenance,
  type HudMaintenanceResult,
} from "./hudPhotos";
import { getStore } from "./store";
import { searchUnsplash, trackUnsplashDownload } from "./unsplash";

/** True when photos can be fetched at all (an Unsplash key is configured). */
export function isCardPhotoSourceConfigured(): boolean {
  return Boolean(process.env.UNSPLASH_ACCESS_KEY);
}

/** Runs one maintenance pass for the lobby card photos against the real store and Unsplash. */
export async function runCardPhotoJob(options: { topUpOnly?: boolean } = {}): Promise<MaintenanceResult | null> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) return null;
  return runCardPhotoMaintenance({
    store: getStore(),
    search: (query) => searchUnsplash(accessKey, query, "landscape", SEARCH_POOL_SIZE, IMAGE_WIDTH),
    onUsed: (candidate) => trackUnsplashDownload(accessKey, candidate.downloadLocation),
    topUpOnly: options.topUpOnly,
  });
}

/** Runs one maintenance pass for the level-card photos. */
export async function runHudPhotoJob(options: { topUpOnly?: boolean } = {}): Promise<HudMaintenanceResult | null> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) return null;
  return runHudPhotoMaintenance({
    store: getStore(),
    search: (query) => searchUnsplash(accessKey, query, "landscape", HUD_SEARCH_POOL_SIZE, HUD_IMAGE_WIDTH),
    onUsed: (candidate) => trackUnsplashDownload(accessKey, candidate.downloadLocation),
    topUpOnly: options.topUpOnly,
  });
}

const SEED_RETRY_AFTER_MS = 30 * 60 * 1000;

/** First-run seeding with a shared in-flight run and a 30 minute pause after an attempt (protects the hourly limit). */
function createSeeder(run: () => Promise<unknown>) {
  let seeding: Promise<void> | null = null;
  let lastAttempt = 0;
  return (needed: boolean): Promise<void> | void => {
    if (!isCardPhotoSourceConfigured() || !needed) return;
    if (seeding) return seeding;
    if (Date.now() - lastAttempt < SEED_RETRY_AFTER_MS) return;
    lastAttempt = Date.now();
    seeding = run()
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        seeding = null;
      });
    return seeding;
  };
}

const seedCards = createSeeder(() => runCardPhotoJob({ topUpOnly: true }));
const seedHud = createSeeder(() => runHudPhotoJob({ topUpOnly: true }));

/** Fills the lobby card pools below 5 photos once (first visitor), see createSeeder. */
export async function ensureCardPhotosSeeded(existingCounts: Record<string, number>): Promise<void> {
  await seedCards(CARD_IDS.some((id) => (existingCounts[id] ?? 0) < INITIAL_PHOTOS_PER_CARD));
}

/** Gives the level card one photo per level theme once (first visitor). */
export async function ensureHudPhotosSeeded(count: number): Promise<void> {
  await seedHud(count < HUD_LEVELS);
}
