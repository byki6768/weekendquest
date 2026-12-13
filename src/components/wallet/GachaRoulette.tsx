"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Dices, Sparkles } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { RippleButton } from "@/components/common/RippleButton";
import { useQuestFlow } from "@/hooks/useQuestFlow";
import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID, QUEST_CATEGORY_IDS } from "@/lib/categories";
import { fireConfetti, fireSparkBurst, vibrate } from "@/lib/effects";
import { springs } from "@/lib/motion/presets";
import type { QuestCategoryId } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { WalletCard } from "./WalletCard";

type Phase = "idle" | "spinning" | "revealed";

const REVEAL_PARTICLES = Array.from({ length: 14 }, (_, index) => {
  const angle = (index / 14) * Math.PI * 2;
  return { x: Math.cos(angle) * 130, y: Math.sin(angle) * 110, delay: (index % 4) * 0.03 };
});

/**
 * Feature 1 - Weekend Gacha Roulette.
 * Fast momentum spin with a cubic deceleration (delay = 45 + progress^3 * 260),
 * then a spring-bounce winner reveal with a white burst and sparkles.
 */
export function GachaRoulette() {
  const { t } = useT();
  const closeModal = useAppStore((state) => state.closeModal);
  const unlockBadge = useAppStore((state) => state.unlockBadge);
  const { begin } = useQuestFlow();

  const [phase, setPhase] = useState<Phase>("idle");
  const [index, setIndex] = useState(0);
  const [winner, setWinner] = useState<QuestCategoryId | null>(null);
  const timers = useRef<number[]>([]);
  const hasSpun = useRef(false);
  const winnerCard = useRef<HTMLDivElement>(null);

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const spin = useCallback(() => {
    if (phase === "spinning") return;
    clearTimers();
    hasSpun.current = true;
    setPhase("spinning");
    setWinner(null);

    const count = QUEST_CATEGORY_IDS.length;
    const winnerIndex = Math.floor(Math.random() * count);
    const startIndex = index;
    const totalSteps = 24 + ((winnerIndex - startIndex + count) % count);

    let elapsed = 0;
    for (let step = 1; step <= totalSteps; step += 1) {
      const progress = step / totalSteps;
      elapsed += 45 + Math.pow(progress, 3) * 260;
      const isLast = step === totalSteps;
      timers.current.push(
        window.setTimeout(() => {
          setIndex((startIndex + step) % count);
          if (isLast) {
            setWinner(QUEST_CATEGORY_IDS[winnerIndex]);
            setPhase("revealed");
            vibrate([30, 40, 60]);
            void fireSparkBurst({ x: 0.5, y: 0.45 });
            void fireConfetti({ x: 0.5, y: 0.5 }, 70);
          }
        }, elapsed),
      );
    }
  }, [clearTimers, index, phase]);

  const finish = useCallback(
    (continueFlow: boolean) => {
      clearTimers();
      if (hasSpun.current) unlockBadge("fateSeeker");
      closeModal();
      if (continueFlow && winner) {
        const element = winnerCard.current;
        begin(winner, element);
      }
    },
    [begin, clearTimers, closeModal, unlockBadge, winner],
  );

  const current = CATEGORY_BY_ID[QUEST_CATEGORY_IDS[index]];
  const prev = CATEGORY_BY_ID[QUEST_CATEGORY_IDS[(index - 1 + QUEST_CATEGORY_IDS.length) % QUEST_CATEGORY_IDS.length]];
  const next = CATEGORY_BY_ID[QUEST_CATEGORY_IDS[(index + 1) % QUEST_CATEGORY_IDS.length]];
  const spinning = phase === "spinning";

  return (
    <Modal
      title={t("gacha.title")}
      subtitle={t("gacha.subtitle")}
      onClose={() => finish(false)}
      testId="gacha-modal"
    >
      <div className="flex flex-col items-center gap-4 pt-1">
        <div className="relative flex w-full max-w-sm flex-col items-center gap-2 overflow-hidden rounded-[28px] bg-canvas px-4 py-4">
          <motion.div
            aria-hidden
            className="w-[78%] origin-bottom opacity-45"
            animate={{ scale: 0.88, y: spinning ? [0, 3, 0] : 0 }}
            transition={{ duration: 0.2 }}
          >
            <WalletCard category={prev} variant="row" height={52} interactive={false} />
          </motion.div>

          <div className="relative w-full" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={phase === "revealed" ? `winner-${current.id}` : `tick-${index}`}
                ref={phase === "revealed" ? winnerCard : undefined}
                data-testid={phase === "revealed" ? "gacha-winner" : "gacha-current"}
                initial={
                  phase === "revealed"
                    ? { scale: 0.6, opacity: 0.4 }
                    : { y: -26, opacity: 0.2, scale: 0.97 }
                }
                animate={phase === "revealed" ? { scale: [0.6, 1.1, 1], opacity: 1 } : { y: 0, opacity: 1, scale: 1 }}
                exit={phase === "revealed" ? undefined : { y: 26, opacity: 0, scale: 0.97 }}
                transition={
                  phase === "revealed" ? { ...springs.bouncy, duration: 0.7 } : { duration: spinning ? 0.07 : 0.2 }
                }
              >
                <WalletCard category={current} height={176} interactive={false} />
              </motion.div>
            </AnimatePresence>

            {phase === "revealed" && (
              <>
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
                  initial={{ scale: 0, opacity: 0.95 }}
                  animate={{ scale: 3.4, opacity: 0 }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                />
                {REVEAL_PARTICLES.map((particle, i) => (
                  <motion.span
                    key={i}
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-1/2 text-amber-400"
                    initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                    animate={{ x: particle.x, y: particle.y, scale: [0, 1.2, 0], opacity: [1, 1, 0] }}
                    transition={{ duration: 0.9, delay: particle.delay, ease: "easeOut" }}
                  >
                    <Sparkles size={18} />
                  </motion.span>
                ))}
              </>
            )}
          </div>

          <motion.div aria-hidden className="w-[78%] origin-top opacity-45" animate={{ scale: 0.88 }}>
            <WalletCard category={next} variant="row" height={52} interactive={false} />
          </motion.div>
        </div>

        <p className="min-h-6 text-center text-sm font-semibold text-muted" data-testid="gacha-status">
          {phase === "idle" && t("gacha.idle")}
          {phase === "spinning" && t("gacha.spinning")}
          {phase === "revealed" && winner && (
            <span className="text-ink">
              {t("gacha.winnerLabel")}: <b>{t(`categories.${winner}.name`)}</b>
            </span>
          )}
        </p>

        <div className="flex w-full max-w-sm flex-col gap-2 sm:flex-row">
          {phase === "revealed" && (
            <RippleButton
              data-testid="gacha-go"
              className="flex-1"
              onClick={() => finish(true)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {t("gacha.go")}
            </RippleButton>
          )}
          <RippleButton
            data-testid="gacha-spin"
            variant={phase === "revealed" ? "soft" : "primary"}
            className="flex-1"
            onClick={spin}
            disabled={spinning}
          >
            <Dices size={18} aria-hidden />
            {phase === "revealed" ? t("gacha.again") : spinning ? t("gacha.spinning") : t("gacha.spin")}
          </RippleButton>
        </div>
      </div>
    </Modal>
  );
}
