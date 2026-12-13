"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useHudPhotos } from "@/hooks/useHudPhotos";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { useT } from "@/hooks/useT";

/**
 * The picture in the lobby level card. Shows the newest photo (fully opaque); every tap / click steps back to the
 * previous photo and wraps around after the oldest. Without photos the drawn illustration (`fallback`) is shown.
 */
export function HudPhotoSwitcher({ fallback }: { fallback: ReactNode }) {
  const photos = useHudPhotos();
  const { reduced } = useMotionPreference();
  const { t } = useT();
  const [index, setIndex] = useState(0);

  if (photos.length === 0) return <>{fallback}</>;
  // The pool can change after a refresh; the modulo keeps the position inside it.
  const photo = photos[index % photos.length];

  return (
    <>
      <AnimatePresence initial={false}>
        <motion.img
          key={photo.id}
          src={photo.url}
          alt={photo.alt}
          draggable={false}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.25 }}
          className="absolute inset-0 size-full object-cover"
          data-testid="hud-photo"
          data-photo-id={photo.id}
        />
      </AnimatePresence>
      <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/45 to-transparent px-1.5 pt-3 pb-0.5 text-[8px] leading-tight font-semibold text-white">
        {photo.photographerName}
      </span>
      <button
        type="button"
        data-testid="hud-photo-next"
        aria-label={t("hud.photoPrevious")}
        title={`${t("hud.photoPrevious")} (${photo.photographerName} / Unsplash)`}
        onClick={(event) => {
          // The whole level card opens the rewards sheet; the picture has its own job.
          event.stopPropagation();
          setIndex((value) => (value + 1) % photos.length);
        }}
        onKeyDown={(event) => event.stopPropagation()}
        className="absolute inset-0 cursor-pointer"
      />
    </>
  );
}
