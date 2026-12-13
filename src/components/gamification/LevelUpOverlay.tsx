"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trophy } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { useCountUp } from "@/hooks/useCountUp";
import { useT } from "@/hooks/useT";
import { fireFirework } from "@/lib/effects";
import { titleKey, unlocksAtLevel } from "@/lib/levels";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";

function LevelUp({ level }: { level: number }) {
  const { t } = useT();
  const dismiss = useAppStore((state) => state.dismissLevelUp);
  const openModal = useAppStore((state) => state.openModal);
  const shown = useCountUp(level, 0.9);
  const unlocks = unlocksAtLevel(level);
  const seeRewards = () => {
    dismiss();
    openModal("levels");
  };

  useEffect(() => {
    void fireFirework();
    const timer = window.setTimeout(dismiss, 6000);
    return () => window.clearTimeout(timer);
  }, [dismiss]);

  return (
    <motion.div
      className="absolute inset-0 z-[85] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={dismiss} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={t("levelUp.title")}
        data-testid="levelup-overlay"
        className="relative z-10 flex w-[min(86%,21rem)] flex-col items-center gap-3 rounded-[32px] paper px-6 py-8 text-center shadow-lift"
        initial={{ scale: 0.5, y: 60, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={springs.bouncy}
      >
        {[0, 0.25, 0.5].map((delay) => (
          <motion.span
            key={delay}
            aria-hidden
            className="pointer-events-none absolute top-14 size-24 rounded-full border-4 border-sunset"
            initial={{ scale: 0.6, opacity: 0.7 }}
            animate={{ scale: 3, opacity: 0 }}
            transition={{ duration: 1.5, delay, repeat: 1, ease: "easeOut" }}
          />
        ))}
        <motion.div
          className="flex size-24 items-center justify-center rounded-full bg-linear-to-br from-sunset to-coral text-white shadow-lift"
          animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        >
          <Trophy size={44} aria-hidden />
        </motion.div>
        <h2 className="text-3xl font-black tracking-tight text-sunset">{t("levelUp.title")}</h2>
        <p className="text-6xl font-black tabular-nums" data-testid="levelup-number">
          {shown}
        </p>
        <p className="text-sm font-semibold text-muted">{t("levelUp.subtitle", { level })}</p>
        <div className="w-full rounded-2xl bg-sun px-4 py-3 text-sm" data-testid="levelup-rewards">
          <p className="text-[11px] font-extrabold tracking-[0.12em] text-muted uppercase">{t("levelUp.newTitle")}</p>
          <p className="text-base font-extrabold" data-testid="levelup-title">
            {t(titleKey(level))}
          </p>
          {unlocks.themes.map((id) => (
            <p key={id} className="mt-1 font-semibold">
              {t("levelUp.unlockedTheme", { name: t(`levels.themes.${id}`) })}
            </p>
          ))}
          {unlocks.artCount > 0 && (
            <p className="mt-1 font-semibold">{t("levelUp.unlockedScenes", { count: unlocks.artCount })}</p>
          )}
        </div>
        <RippleButton data-testid="levelup-dismiss" className="mt-1 w-full" onClick={dismiss}>
          {t("levelUp.cta")}
        </RippleButton>
        <button
          type="button"
          data-testid="levelup-rewards-open"
          onClick={seeRewards}
          className="min-h-11 text-sm font-extrabold text-violet underline-offset-2 hover:underline"
        >
          {t("levelUp.viewRewards")}
        </button>
      </motion.div>
    </motion.div>
  );
}

export function LevelUpOverlay() {
  const level = useAppStore((state) => state.levelUp);
  const rewardPending = useAppStore((state) => state.rewardQueue.length > 0);
  return <AnimatePresence>{level !== null && !rewardPending && <LevelUp key={level} level={level} />}</AnimatePresence>;
}
