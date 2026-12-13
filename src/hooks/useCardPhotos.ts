"use client";

import { useEffect, useState } from "react";
import type { CardPhoto, CategoryId } from "@/lib/types";

export type CardPhotoItem = Omit<CardPhoto, "cardId" | "sourceId">;
type PhotoMap = Partial<Record<CategoryId, CardPhotoItem[]>>;

let pending: Promise<PhotoMap> | null = null;

/** One request per page load, shared by all seven cards. A failure just means "no photos" (gradient only). */
function loadPhotos(): Promise<PhotoMap> {
  if (!pending) {
    pending = fetch("/api/card-photos")
      .then((response) => (response.ok ? (response.json() as Promise<{ photos?: PhotoMap }>) : { photos: {} }))
      .then((data) => data.photos ?? {})
      .catch(() => ({}));
  }
  return pending;
}

export function useCardPhotos(cardId: CategoryId): CardPhotoItem[] {
  const [photos, setPhotos] = useState<CardPhotoItem[]>([]);
  useEffect(() => {
    let active = true;
    void loadPhotos().then((map) => {
      if (active) setPhotos(map[cardId] ?? []);
    });
    return () => {
      active = false;
    };
  }, [cardId]);
  return photos;
}
