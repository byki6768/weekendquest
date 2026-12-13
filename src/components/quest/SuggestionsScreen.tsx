"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, RotateCcw, X } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { useHeroLaunch } from "@/hooks/useHeroLaunch";
import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID, cardGradient } from "@/lib/categories";
import { themedCategory } from "@/lib/levels";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import type { PhotoInfo, Quest } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { ScreenHeader } from "./ScreenHeader";
import { SwipeCard, type SwipeCardHandle } from "./SwipeCard";

/** S05 - Tinder-style deck: right = LIKE (saved to the pocket), left = PASS. */
export function SuggestionsScreen() {
  const { t } = useT();
  const layout = useAppStore((state) => state.resolvedLayout);
  const quests = useAppStore((state) => state.quests);
  const decisions = useAppStore((state) => state.decisions);
  const decide = useAppStore((state) => state.decide);
  const resetDecisions = useAppStore((state) => state.resetDecisions);
  const savedQuests = useAppStore((state) => state.savedQuests);
  const questSource = useAppStore((state) => state.questSource);
  const navigate = useAppStore((state) => state.navigate);
  const setActiveQuest = useAppStore((state) => state.setActiveQuest);
  const openModal = useAppStore((state) => state.openModal);
  const theme = useAppStore((state) => state.cardTheme);
  const heroLaunch = useHeroLaunch();
  const topRef = useRef<SwipeCardHandle>(null);

  const remaining = quests.filter((quest) => !decisions[quest.id]);
  const visible = remaining.slice(0, 3);
  const horizontal = layout === "mobile_landscape";
  const likedCount = Object.values(decisions).filter((value) => value === "like").length;

  const handleDecide = (quest: Quest, decision: "like" | "pass") => {
    decide(quest, decision);
  };

  const handleInspect = (quest: Quest, element: Element | null, photo: PhotoInfo | null) => {
    setActiveQuest(quest.id);
    const background = photo
      ? `${photo.avgColor} url(${photo.url}) center / cover no-repeat`
      : cardGradient(themedCategory(CATEGORY_BY_ID[quest.category], theme));
    heroLaunch(element, background, 28, () => navigate("report"));
  };

  const deck = (
    <div className={cn("relative flex-1", !horizontal && "min-h-[360px]")} data-testid="swipe-deck">
      <AnimatePresence initial={false}>
        {[...visible].reverse().map((quest) => {
          const depth = visible.indexOf(quest);
          return (
            <SwipeCard
              key={quest.id}
              ref={depth === 0 ? topRef : undefined}
              quest={quest}
              depth={depth}
              horizontal={horizontal}
              onDecide={handleDecide}
              onInspect={handleInspect}
            />
          );
        })}
      </AnimatePresence>

      {remaining.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={springs.bouncy}
          data-testid="deck-empty"
          className="surface absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <span className="text-5xl" aria-hidden>
            🎉
          </span>
          <h2 className="text-xl font-extrabold">{t("suggestions.done")}</h2>
          <p className="max-w-64 text-sm text-muted">{t("suggestions.doneBody", { count: likedCount })}</p>
          <div className="mt-2 flex w-full max-w-64 flex-col gap-2">
            {savedQuests.length > 0 && (
              <RippleButton onClick={() => openModal("pocket")}>{t("suggestions.pocket")}</RippleButton>
            )}
            <RippleButton variant="soft" onClick={resetDecisions}>
              <RotateCcw size={16} aria-hidden /> {t("suggestions.startOver")}
            </RippleButton>
            <RippleButton variant="ghost" onClick={() => navigate("lobby")}>
              {t("suggestions.toLobby")}
            </RippleButton>
          </div>
        </motion.div>
      )}
    </div>
  );

  const actions = remaining.length > 0 && (
    <div className={cn("flex items-center justify-center pt-1", horizontal ? "flex-col gap-4 pt-0" : "gap-6")}>
      <motion.button
        type="button"
        data-testid="pass-button"
        aria-label={t("suggestions.passBtn")}
        whileTap={{ scale: 0.86 }}
        whileHover={{ scale: 1.06 }}
        onClick={() => topRef.current?.fly("pass")}
        className="flex size-16 items-center justify-center rounded-full paper text-coral shadow-lift"
      >
        <X size={30} strokeWidth={3} aria-hidden />
      </motion.button>
      <p className="w-20 text-center text-xs font-bold text-muted" data-testid="remaining">
        {t("suggestions.remaining", { count: remaining.length })}
      </p>
      <motion.button
        type="button"
        data-testid="like-button"
        aria-label={t("suggestions.likeBtn")}
        whileTap={{ scale: 0.86 }}
        whileHover={{ scale: 1.06 }}
        onClick={() => topRef.current?.fly("like")}
        className="flex size-16 items-center justify-center rounded-full bg-mint text-white shadow-lift"
      >
        <Heart size={28} strokeWidth={2.6} fill="currentColor" aria-hidden />
      </motion.button>
    </div>
  );

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col gap-2 overflow-hidden px-4 pt-2 pb-3">
      <ScreenHeader
        title={t("suggestions.title")}
        subtitle={t("suggestions.subtitle")}
        onBack={() => navigate("timeframe")}
      />
      <div className="flex min-h-0 flex-1 flex-col gap-5">
        <div className={cn("flex min-h-0 flex-1 gap-3", horizontal ? "flex-row-reverse items-stretch" : "flex-col")}>
          {deck}
          {actions}
        </div>
      </div>
      {questSource && !horizontal && (
        <p className="text-center text-[11px] font-semibold text-muted" data-testid="quest-source">
          {questSource === "gemini" ? t("loading.sourceGemini") : t("loading.sourceMock")}
        </p>
      )}
    </div>
  );
}
