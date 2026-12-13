"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { CATEGORY_BY_ID, cardGradient } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { themedCategory } from "@/lib/levels";
import { useAppStore } from "@/store/useAppStore";
import type { PhotoInfo, QuestCategoryId } from "@/lib/types";
import { CategoryIcon } from "@/components/wallet/CategoryIcon";

interface QuestPhotoProps {
  photo: PhotoInfo | null;
  category: QuestCategoryId;
  className?: string;
  children?: ReactNode;
  priority?: boolean;
}

/**
 * Photo area with a graceful fallback: a category gradient + icon is always shown first and
 * (when a Pexels photo exists) the picture fades in on top using its average color as blur-up.
 */
export function QuestPhoto({ photo, category, className, children, priority }: QuestPhotoProps) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const theme = useAppStore((state) => state.cardTheme);
  const def = themedCategory(CATEGORY_BY_ID[category], theme);
  const loaded = photo !== null && loadedUrl === photo.url;

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ background: photo ? photo.avgColor : cardGradient(def) }}
    >
      {!photo && (
        <div className="absolute inset-0 flex items-center justify-center text-ink/45">
          <div className="animate-float flex size-24 items-center justify-center rounded-[32px] bg-white/20 backdrop-blur-sm">
            <CategoryIcon id={category} size={46} />
          </div>
        </div>
      )}
      {photo && (
        <Image
          src={photo.url}
          alt={photo.alt}
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, 720px"
          onLoad={() => setLoadedUrl(photo.url)}
          className="object-cover transition-opacity duration-700"
          style={{ opacity: loaded ? 1 : 0 }}
        />
      )}
      {children}
    </div>
  );
}
