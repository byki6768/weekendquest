import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import { searchUnsplash, trackUnsplashDownload } from "@/lib/server/unsplash";
import type { PhotoInfo } from "@/lib/types";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  query: z.string().trim().min(2).max(80),
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
});

type Orientation = "portrait" | "landscape";

/**
 * Pexels is kept only as a spare. It is NEVER used (even when PEXELS_API_KEY is set) unless this constant is
 * changed to true in code. Change it only when the owner explicitly asks for it.
 */
const PEXELS_ENABLED = false as boolean;

// Long cache because Unsplash's demo mode allows only 50 API calls per hour.
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; photo: PhotoInfo | null }>();

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  return hash;
}

function placeholder() {
  return NextResponse.json({ source: "placeholder" as const });
}

/** Unsplash: hotlink the returned URLs, credit photographer + Unsplash (see lib/server/unsplash.ts). */
async function fromUnsplash(accessKey: string, query: string, orientation: Orientation, seed: string): Promise<PhotoInfo | null | "error"> {
  const results = await searchUnsplash(accessKey, query, orientation, 10);
  if (results === "error") return "error";
  if (results.length === 0) return null;
  const pick = results[hashString(seed) % results.length];
  trackUnsplashDownload(accessKey, pick.downloadLocation);
  return {
    url: pick.url,
    avgColor: pick.avgColor,
    alt: pick.alt,
    photographerName: pick.photographerName,
    photographerUrl: pick.photographerUrl,
    provider: "unsplash",
    providerUrl: pick.providerUrl,
  };
}
interface PexelsPhoto {
  alt?: string;
  avg_color?: string;
  photographer: string;
  photographer_url: string;
  src: { large2x: string; large: string; portrait: string; landscape: string };
}

/** Pexels spare provider (disabled, see PEXELS_ENABLED). */
async function fromPexels(apiKey: string, query: string, orientation: Orientation, seed: string): Promise<PhotoInfo | null | "error"> {
  const url = new URL("https://api.pexels.com/v1/search");
  url.searchParams.set("query", query);
  url.searchParams.set("orientation", orientation);
  url.searchParams.set("per_page", "10");
  const response = await fetch(url, { headers: { Authorization: apiKey }, cache: "no-store" });
  if (!response.ok) return "error";
  const remaining = Number(response.headers.get("x-ratelimit-remaining"));
  if (Number.isFinite(remaining) && remaining <= 0) return "error";

  const photos = ((await response.json()) as { photos?: PexelsPhoto[] }).photos ?? [];
  if (photos.length === 0) return null;
  const pick = photos[hashString(seed) % photos.length];
  return {
    url: orientation === "portrait" ? pick.src.large2x || pick.src.portrait : pick.src.large2x || pick.src.landscape,
    avgColor: pick.avg_color || "#E8DFD2",
    alt: pick.alt || query,
    photographerName: pick.photographer,
    photographerUrl: pick.photographer_url,
    provider: "pexels",
    providerUrl: "https://www.pexels.com",
  };
}

export async function GET(req: NextRequest) {
  const parsed = querySchema.safeParse({
    query: req.nextUrl.searchParams.get("query") ?? "",
    orientation: req.nextUrl.searchParams.get("orientation") ?? undefined,
  });
  if (!parsed.success) return NextResponse.json({ error: "Invalid query" }, { status: 400 });

  const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;
  const pexelsKey = PEXELS_ENABLED ? process.env.PEXELS_API_KEY : undefined;
  if (!unsplashKey && !pexelsKey) return placeholder();
  if (!checkRateLimit(`photo:${clientKey(req.headers)}`, 120, 10 * 60 * 1000)) return placeholder();

  const { query, orientation } = parsed.data;
  const cacheKey = `${orientation}:${query.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.photo ? NextResponse.json({ source: "photo" as const, photo: cached.photo }) : placeholder();
  }

  try {
    // Unsplash only (Pexels stays off while PEXELS_ENABLED is false).
    let result: PhotoInfo | null | "error" = "error";
    if (unsplashKey) result = await fromUnsplash(unsplashKey, query, orientation, cacheKey);
    if ((result === "error" || result === null) && pexelsKey) {
      const fallback = await fromPexels(pexelsKey, query, orientation, cacheKey);
      if (fallback !== "error" && fallback !== null) result = fallback;
    }
    // Rate limits / provider errors: back off quietly to the placeholder, and do not cache the failure.
    if (result === "error") return placeholder();
    cache.set(cacheKey, { at: Date.now(), photo: result });
    return result ? NextResponse.json({ source: "photo" as const, photo: result }) : placeholder();
  } catch {
    return placeholder();
  }
}
