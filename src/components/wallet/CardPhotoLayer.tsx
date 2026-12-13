"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCardPhotos, type CardPhotoItem } from "@/hooks/useCardPhotos";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { useT } from "@/hooks/useT";
import type { CategoryId } from "@/lib/types";

/** A photo stays 10-60 minutes before the next one fades in. */
const MIN_MINUTES = 10;
const MAX_MINUTES = 60;
/** Photos are shown at 75-85% opacity so the card colour and text stay readable. */
const MIN_OPACITY = 0.75;
const MAX_OPACITY = 0.85;
const FADE_SECONDS = 1.2;
const RETRY_MS = 15_000;

interface ShownPhoto {
  photo: CardPhotoItem;
  opacity: number;
}

/**
 * Semi-transparent photo behind a lobby card. A random photo of the card's pool is shown and swapped for another
 * random one after a random 10-60 minutes (cross-fade). Without photos nothing renders and the gradient stays.
 */
export function CardPhotoLayer({ cardId, showCredit = false }: { cardId: CategoryId; showCredit?: boolean }) {
  const photos = useCardPhotos(cardId);
  const { reduced } = useMotionPreference();
  const { t } = useT();
  const [shown, setShown] = useState<ShownPhoto | null>(null);

  useEffect(() => {
    if (photos.length === 0) return;
    let cancelled = false;
    let timer: number | undefined;

    const showNext = (previousId?: string) => {
      const choices = photos.length > 1 ? photos.filter((item) => item.id !== previousId) : photos;
      const photo = choices[Math.floor(Math.random() * choices.length)];
      const image = new Image();
      image.onload = () => {
        if (cancelled) return;
        setShown({ photo, opacity: MIN_OPACITY + Math.random() * (MAX_OPACITY - MIN_OPACITY) });
        const minutes = MIN_MINUTES + Math.random() * (MAX_MINUTES - MIN_MINUTES);
        timer = window.setTimeout(() => showNext(photo.id), minutes * 60_000);
      };
      image.onerror = () => {
        if (!cancelled) timer = window.setTimeout(() => showNext(photo.id), RETRY_MS);
      };
      image.src = photo.url;
    };

    showNext();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [photos]);

  if (!shown) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" data-testid={`card-photo-${cardId}`}>
      <AnimatePresence>
        <motion.img
          key={shown.photo.id}
          src={shown.photo.url}
          alt=""
          draggable={false}
          initial={{ opacity: 0 }}
          animate={{ opacity: shown.opacity }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : FADE_SECONDS, ease: "easeInOut" }}
          className="absolute inset-0 size-full object-cover"
          data-opacity={shown.opacity.toFixed(2)}
        />
      </AnimatePresence>
      {/* Soft light scrim on the text side keeps the dark ink text readable on any photo. */}
      <div className="absolute inset-0 bg-linear-to-r from-white/55 via-white/20 to-transparent" />
      {showCredit && (
        <span className="absolute right-3 bottom-1.5 max-w-[60%] truncate text-[9px] font-semibold text-ink/55">
          {t("report.credit", { name: shown.photo.photographerName, provider: "Unsplash" })}
        </span>
      )}
    </div>
  );
}
