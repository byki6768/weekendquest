import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import type { PhotoInfo } from "@/lib/types";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  query: z.string().trim().min(2).max(80),
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
});

interface PexelsPhoto {
  alt?: string;
  avg_color?: string;
  url: string;
  photographer: string;
  photographer_url: string;
  src: { large2x: string; large: string; portrait: string; landscape: string };
}

const CACHE_TTL_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; photo: PhotoInfo | null }>();

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  return hash;
}

function placeholder() {
  return NextResponse.json({ source: "placeholder" as const });
}

export async function GET(req: NextRequest) {
  const parsed = querySchema.safeParse({
    query: req.nextUrl.searchParams.get("query") ?? "",
    orientation: req.nextUrl.searchParams.get("orientation") ?? undefined,
  });
  if (!parsed.success) return NextResponse.json({ error: "Invalid query" }, { status: 400 });

  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) return placeholder();
  if (!checkRateLimit(`photo:${clientKey(req.headers)}`, 120, 10 * 60 * 1000)) return placeholder();

  const { query, orientation } = parsed.data;
  const cacheKey = `${orientation}:${query.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.photo ? NextResponse.json({ source: "pexels" as const, photo: cached.photo }) : placeholder();
  }

  try {
    const url = new URL("https://api.pexels.com/v1/search");
    url.searchParams.set("query", query);
    url.searchParams.set("orientation", orientation);
    url.searchParams.set("per_page", "10");
    const response = await fetch(url, { headers: { Authorization: apiKey }, cache: "no-store" });

    // Respect the provider's rate limits: back off quietly to the placeholder.
    if (!response.ok) return placeholder();
    const remaining = Number(response.headers.get("x-ratelimit-remaining"));
    if (Number.isFinite(remaining) && remaining <= 0) return placeholder();

    const data = (await response.json()) as { photos?: PexelsPhoto[] };
    const photos = data.photos ?? [];
    if (photos.length === 0) {
      cache.set(cacheKey, { at: Date.now(), photo: null });
      return placeholder();
    }
    const pick = photos[hashString(cacheKey) % photos.length];
    const photo: PhotoInfo = {
      url: orientation === "portrait" ? pick.src.large2x || pick.src.portrait : pick.src.large2x || pick.src.landscape,
      avgColor: pick.avg_color || "#E8DFD2",
      alt: pick.alt || query,
      photographerName: pick.photographer,
      photographerUrl: pick.photographer_url,
      pexelsUrl: pick.url,
    };
    cache.set(cacheKey, { at: Date.now(), photo });
    return NextResponse.json({ source: "pexels" as const, photo });
  } catch {
    return placeholder();
  }
}
