import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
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

// Unsplash asks for these UTM parameters on every link back to them.
const UTM = "utm_source=weekend_quest&utm_medium=referral";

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

interface UnsplashResult {
  alt_description?: string | null;
  description?: string | null;
  color?: string | null;
  urls: { regular: string };
  user: { name: string; links: { html: string } };
  links: { html: string; download_location: string };
}

/** Unsplash: https://unsplash.com/documentation (hotlink the returned URLs, credit photographer + Unsplash). */
async function fromUnsplash(accessKey: string, query: string, orientation: Orientation, seed: string): Promise<PhotoInfo | null | "error"> {
  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", query);
  url.searchParams.set("orientation", orientation);
  url.searchParams.set("per_page", "10");
  url.searchParams.set("content_filter", "high");
  const response = await fetch(url, {
    headers: { Authorization: `Client-ID ${accessKey}`, "Accept-Version": "v1" },
    cache: "no-store",
  });
  if (!response.ok) return "error";
  const remaining = Number(response.headers.get("x-ratelimit-remaining"));
  if (Number.isFinite(remaining) && remaining <= 0) return "error";

  const results = ((await response.json()) as { results?: UnsplashResult[] }).results ?? [];
  if (results.length === 0) return null;
  const pick = results[hashString(seed) % results.length];

  // Required by the API guidelines: report that the photo is being used (does not count toward the rate limit).
  void fetch(`${pick.links.download_location}${pick.links.download_location.includes("?") ? "&" : "?"}client_id=${encodeURIComponent(accessKey)}`, {
    cache: "no-store",
  }).catch(() => undefined);

  return {
    url: pick.urls.regular,
    avgColor: pick.color || "#E8DFD2",
    alt: pick.alt_description || pick.description || query,
    photographerName: pick.user.name,
    photographerUrl: `${pick.user.links.html}?${UTM}`,
    provider: "unsplash",
    providerUrl: `https://unsplash.com/?${UTM}`,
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
