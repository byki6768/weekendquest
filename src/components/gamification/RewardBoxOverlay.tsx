"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Gift } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { useT } from "@/hooks/useT";
import { fireConfetti, fireSparkBurst, vibrate } from "@/lib/effects";
import { springs } from "@/lib/motion/presets";
import { BADGE_BONUS_XP } from "@/lib/xp";
import type { BadgeId } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { BadgeMedal } from "./BadgeMedal";

function RewardBox({ badgeId }: { badgeId: BadgeId }) {
  const { t } = useT();
  const claimReward = useAppStore((state) => state.claimReward);
  const [opened, setOpened] = useState(false);

  const open = () => {
    if (opened) return;
    setOpened(true);
    vibrate([40, 30, 80]);
    void fireSparkBurst({ x: 0.5, y: 0.42 });
    void fireConfetti({ x: 0.5, y: 0.5 }, 110);
  };

  return (
    <motion.div
      className="absolute inset-0 z-[80] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-ink/55 backdrop-blur-sm" />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={t("reward.title")}
        data-testid="reward-overlay"
        className="relative z-10 flex w-[min(88%,22rem)] flex-col items-center gap-4 rounded-[32px] paper px-6 pt-8 pb-6 text-center shadow-lift"
        initial={{ scale: 0.4, y: 80, rotate: -8, opacity: 0 }}
        animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }}
        transition={springs.bouncy}
      >
        <h2 className="text-xl font-extrabold">{t("reward.title")}</h2>

        <div className="relative flex h-40 w-40 items-end justify-center">
          <AnimatePresence initial={false}>
            {opened && (
              <motion.div
                key="medal"
                className="absolute bottom-6"
                initial={{ y: 0, scale: 0.2, opacity: 0 }}
                animate={{ y: -34, scale: 1.35, opacity: 1 }}
                transition={{ ...springs.bouncy, delay: 0.12 }}
              >
                <BadgeMedal id={badgeId} size={84} />
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            data-testid="reward-box"
            aria-label={t("reward.tap")}
            onClick={open}
            disabled={opened}
            whileTap={{ scale: 0.94 }}
            className={`relative h-28 w-32 ${opened ? "" : "animate-wobble"}`}
          >
            {/* Box body */}
            <span className="absolute inset-x-0 bottom-0 h-20 rounded-2xl bg-linear-to-br from-violet to-coral shadow-lift" />
            <span className="absolute bottom-0 left-1/2 h-20 w-5 -translate-x-1/2 bg-sun/90" />
            {/* Lid */}
            <motion.span
              className="absolute inset-x-[-6px] bottom-16 h-9 origin-bottom-left rounded-xl bg-linear-to-br from-violet to-coral"
              animate={opened ? { y: -46, rotate: -26, x: -14, opacity: 0.0 } : { y: 0, rotate: 0, x: 0, opacity: 1 }}
              transition={springs.bouncy}
            >
              <span className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-sun/90" />
            </motion.span>
            <span className="absolute -top-1 left-1/2 flex -translate-x-1/2 text-sun">
              {!opened && <Gift size={26} aria-hidden />}
            </span>
          </motion.button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {opened ? (
            <motion.div
              key="opened"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-1"
            >
              <p className="text-xs font-bold tracking-wider text-muted uppercase">{t("reward.earned")}</p>
              <p className="text-lg font-extrabold" data-testid="reward-name">
                {t(`badges.items.${badgeId}.name`)}
              </p>
              <p className="text-sm text-muted">{t(`badges.items.${badgeId}.desc`)}</p>
              <p className="mt-1 rounded-full bg-sun px-3 py-1 text-xs font-extrabold text-sunset">
                {t("reward.bonus", { xp: BADGE_BONUS_XP })}
              </p>
            </motion.div>
          ) : (
            <motion.p key="hint" exit={{ opacity: 0 }} className="text-sm font-semibold text-muted">
              {t("reward.tap")}
            </motion.p>
          )}
        </AnimatePresence>

        {opened && (
          <RippleButton
            data-testid="reward-claim"
            className="w-full"
            onClick={claimReward}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {t("reward.cta")}
          </RippleButton>
        )}
      </motion.div>
    </motion.div>
  );
}

/** Feature 5 - Spring Reward Box Unboxing for hidden achievements. */
export function RewardBoxOverlay() {
  const queue = useAppStore((state) => state.rewardQueue);
  const current = queue[0];
  return (
    <AnimatePresence>
      {current && <RewardBox key={`${current}-${queue.length}`} badgeId={current} />}
    </AnimatePresence>
  );
}
