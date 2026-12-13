"use client";

import { useEffect, useState } from "react";
import type { PhotoInfo } from "@/lib/types";

type Orientation = "portrait" | "landscape";

interface PhotoResponse {
  source: "photo" | "placeholder";
  photo?: PhotoInfo;
}

const TTL_MS = 24 * 60 * 60 * 1000;
const memoryCache = new Map<string, PhotoInfo | null>();
const inflight = new Map<string, Promise<PhotoInfo | null>>();

function storageKey(query: string, orientation: Orientation) {
  return `wq-photo:${orientation}:${query.toLowerCase()}`;
}

function readStored(key: string): PhotoInfo | null | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { at: number; photo: PhotoInfo | null };
    if (Date.now() - parsed.at > TTL_MS) return undefined;
    // Placeholder results are not cached on disk so a newly added key is picked up quickly.
    return parsed.photo ?? undefined;
  } catch {
    return undefined;
  }
}

async function loadPhoto(query: string, orientation: Orientation): Promise<PhotoInfo | null> {
  const key = storageKey(query, orientation);
  if (memoryCache.has(key)) return memoryCache.get(key) ?? null;
  const stored = readStored(key);
  if (stored) {
    memoryCache.set(key, stored);
    return stored;
  }
  const existing = inflight.get(key);
  if (existing) return existing;

  const request = (async () => {
    try {
      const params = new URLSearchParams({ query, orientation });
      const response = await fetch(`/api/photo?${params.toString()}`);
      if (!response.ok) return null;
      const data = (await response.json()) as PhotoResponse;
      const photo = data.source === "photo" && data.photo ? data.photo : null;
      memoryCache.set(key, photo);
      if (photo) {
        try {
          localStorage.setItem(key, JSON.stringify({ at: Date.now(), photo }));
        } catch {
          // Storage may be full or unavailable; the in-memory cache is enough.
        }
      }
      return photo;
    } catch {
      return null;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, request);
  return request;
}

/** Loads a stock photo (Unsplash or Pexels) for a search phrase. Returns null while loading or when only the placeholder is available. */
export function usePhoto(query: string | undefined, orientation: Orientation = "portrait") {
  const key = query ? storageKey(query, orientation) : "";
  const [result, setResult] = useState<{ key: string; photo: PhotoInfo | null } | null>(null);

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    loadPhoto(query, orientation).then((photo) => {
      if (!cancelled) setResult({ key, photo });
    });
    return () => {
      cancelled = true;
    };
  }, [query, orientation, key]);

  const settled = result?.key === key;
  return { photo: settled ? result.photo : null, loading: Boolean(query) && !settled };
}
