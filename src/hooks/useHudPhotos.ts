"use client";

import { useEffect, useState } from "react";
import type { HudPhoto } from "@/lib/types";

export type HudPhotoItem = Omit<HudPhoto, "sourceId">;

let pending: Promise<HudPhotoItem[]> | null = null;

/** One request per page load. A failure just means "no photos" (the drawn illustration stays). Newest first. */
function loadPhotos(): Promise<HudPhotoItem[]> {
  if (!pending) {
    pending = fetch("/api/hud-photos")
      .then((response) => (response.ok ? (response.json() as Promise<{ photos?: HudPhotoItem[] }>) : { photos: [] }))
      .then((data) => data.photos ?? [])
      .catch(() => []);
  }
  return pending;
}

export function useHudPhotos(): HudPhotoItem[] {
  const [photos, setPhotos] = useState<HudPhotoItem[]>([]);
  useEffect(() => {
    let active = true;
    void loadPhotos().then((list) => {
      if (active) setPhotos(list);
    });
    return () => {
      active = false;
    };
  }, []);
  return photos;
}
