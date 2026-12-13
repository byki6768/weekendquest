/**
 * Unsplash API helper (server only). Guidelines followed: hotlink the returned image URLs, credit the photographer and
 * Unsplash with UTM links, and report every used photo through `download_location`.
 * Docs: https://unsplash.com/documentation
 */

// Unsplash asks for these UTM parameters on every link back to them.
const UTM = "utm_source=weekend_quest&utm_medium=referral";

export type Orientation = "portrait" | "landscape" | "squarish";

export interface UnsplashCandidate {
  sourceId: string;
  url: string;
  avgColor: string;
  alt: string;
  photographerName: string;
  photographerUrl: string;
  providerUrl: string;
  downloadLocation: string;
}

interface UnsplashResult {
  id: string;
  alt_description?: string | null;
  description?: string | null;
  color?: string | null;
  urls: { regular: string };
  user: { name: string; links: { html: string } };
  links: { html: string; download_location: string };
}

/** "error" = request failed or rate limited (do not cache), [] = no results. */
export async function searchUnsplash(
  accessKey: string,
  query: string,
  orientation: Orientation,
  perPage = 10,
  imageWidth?: number,
): Promise<UnsplashCandidate[] | "error"> {
  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", query);
  url.searchParams.set("orientation", orientation);
  url.searchParams.set("per_page", String(perPage));
  url.searchParams.set("content_filter", "high");
  const response = await fetch(url, {
    headers: { Authorization: `Client-ID ${accessKey}`, "Accept-Version": "v1" },
    cache: "no-store",
  });
  if (!response.ok) return "error";
  const remaining = Number(response.headers.get("x-ratelimit-remaining"));
  if (Number.isFinite(remaining) && remaining <= 0) return "error";

  const results = ((await response.json()) as { results?: UnsplashResult[] }).results ?? [];
  return results.map((item) => {
    let imageUrl = item.urls.regular;
    if (imageWidth) {
      const resized = new URL(imageUrl);
      resized.searchParams.set("w", String(imageWidth));
      resized.searchParams.set("q", "70");
      imageUrl = resized.toString();
    }
    return {
      sourceId: item.id,
      url: imageUrl,
      avgColor: item.color || "#E8DFD2",
      alt: item.alt_description || item.description || query,
      photographerName: item.user.name,
      photographerUrl: `${item.user.links.html}?${UTM}`,
      providerUrl: `https://unsplash.com/?${UTM}`,
      downloadLocation: item.links.download_location,
    };
  });
}

/** Required by the API guidelines: report that a photo is being used (does not count toward the rate limit). */
export function trackUnsplashDownload(accessKey: string, downloadLocation: string): void {
  const separator = downloadLocation.includes("?") ? "&" : "?";
  void fetch(`${downloadLocation}${separator}client_id=${encodeURIComponent(accessKey)}`, { cache: "no-store" }).catch(
    () => undefined,
  );
}
