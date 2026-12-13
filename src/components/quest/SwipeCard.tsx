"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Clock, Flame, Wallet } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { usePhoto } from "@/hooks/usePhoto";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import type { PhotoInfo, Quest } from "@/lib/types";
import { QuestPhoto } from "./QuestPhoto";

export interface SwipeCardHandle {
  fly: (direction: "like" | "pass") => void;
}

interface SwipeCardProps {
  quest: Quest;
  /** 0 = top (draggable), 1..2 = waiting behind. */
  depth: number;
  horizontal?: boolean;
  onDecide: (quest: Quest, decision: "like" | "pass") => void;
  onInspect: (quest: Quest, element: Element | null, photo: PhotoInfo | null) => void;
}

const FLY_DISTANCE = 640;
const DECIDE_OFFSET = 110;
const DECIDE_VELOCITY = 600;

/**
 * Feature 4 - One-hand Swipe Match.
 * x drives rotation (-14deg..+14deg) and the PASS / LIKE stamp opacity.
 */
export const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(function SwipeCard(
  { quest, depth, horizontal = false, onDecide, onInspect },
  ref,
) {
  const { t } = useT();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [24, 130], [0, 1]);
  const passOpacity = useTransform(x, [-130, -24], [1, 0]);
  const likeScale = useTransform(x, [24, 130], [0.7, 1]);
  const passScale = useTransform(x, [-130, -24], [1, 0.7]);
  const photoRef = useRef<HTMLDivElement>(null);
  const { photo } = usePhoto(quest.photoQuery, horizontal ? "landscape" : "portrait");
  const isTop = depth === 0;
  const decided = useRef(false);

  const fly = (direction: "like" | "pass") => {
    if (decided.current) return;
    decided.current = true;
    animate(x, direction === "like" ? FLY_DISTANCE : -FLY_DISTANCE, {
      duration: 0.32,
      ease: "easeIn",
      onComplete: () => onDecide(quest, direction),
    });
  };

  useImperativeHandle(ref, () => ({ fly }));

  return (
    <motion.article
      data-testid={isTop ? "swipe-card-top" : "swipe-card-back"}
      data-quest-id={quest.id}
      inert={!isTop}
      aria-label={quest.title}
      className={cn(
        "surface absolute inset-0 flex touch-pan-y overflow-hidden select-none",
        horizontal ? "flex-row" : "flex-col",
        isTop ? "cursor-grab active:cursor-grabbing" : "pointer-events-none",
      )}
      style={{ x, rotate: isTop ? rotate : 0, zIndex: 10 - depth }}
      animate={{ scale: 1 - depth * 0.05, y: depth * 14, opacity: depth > 2 ? 0 : 1 }}
      transition={springs.soft}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={(_, info) => {
        if (info.offset.x > DECIDE_OFFSET || info.velocity.x > DECIDE_VELOCITY) fly("like");
        else if (info.offset.x < -DECIDE_OFFSET || info.velocity.x < -DECIDE_VELOCITY) fly("pass");
        else animate(x, 0, springs.bouncy);
      }}
    >
      <div ref={photoRef} className={cn("relative", horizontal ? "w-[44%]" : "h-[46%]")}>
        <QuestPhoto photo={photo} category={quest.category} className="h-full w-full" priority={isTop}>
          <div className="absolute top-3 left-3 flex gap-2">
            <span className="glass rounded-full px-3 py-1 text-xs font-extrabold">
              {t(`suggestions.days.${quest.day}`)}
            </span>
          </div>
        </QuestPhoto>

        {/* LIKE / PASS stamps follow the drag distance */}
        <motion.div
          aria-hidden
          data-testid="like-stamp"
          className="absolute top-5 left-4 -rotate-12 rounded-xl border-4 border-mint px-3 py-1 text-2xl font-black tracking-widest text-mint"
          style={{ opacity: likeOpacity, scale: likeScale, background: "rgba(255,255,255,0.9)" }}
        >
          {t("suggestions.like")}
        </motion.div>
        <motion.div
          aria-hidden
          data-testid="pass-stamp"
          className="absolute top-5 right-4 rotate-12 rounded-xl border-4 border-coral px-3 py-1 text-2xl font-black tracking-widest text-coral"
          style={{ opacity: passOpacity, scale: passScale, background: "rgba(255,255,255,0.9)" }}
        >
          {t("suggestions.pass")}
        </motion.div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-4">
        <h2 className="text-lg leading-snug font-extrabold" data-testid="swipe-title">
          {quest.title}
        </h2>
        <p className="line-clamp-3 text-sm text-muted">{quest.summary}</p>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="flex items-center gap-1 rounded-full well px-2.5 py-1">
            <Clock size={13} aria-hidden /> {quest.duration}
          </span>
          <span className="flex items-center gap-1 rounded-full well px-2.5 py-1">
            <Wallet size={13} aria-hidden /> {quest.budget}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-sun px-2.5 py-1 text-sunset">
            <Flame size={13} aria-hidden /> {t("suggestions.vibe")} {quest.vibeScore}
          </span>
        </div>
        <RippleButton
          data-testid="inspect-guide"
          variant="primary"
          className="mt-auto w-full"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => onInspect(quest, photoRef.current, photo)}
        >
          {t("suggestions.inspect")}
        </RippleButton>
      </div>
    </motion.article>
  );
});
