"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Modal } from "@/components/common/Modal";
import { useT } from "@/hooks/useT";
import { BADGES } from "@/lib/badges";
import { listItemVariants, springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";
import { BadgeMedal } from "./BadgeMedal";

export function BadgesModal() {
  const { t } = useT();
  const closeModal = useAppStore((state) => state.closeModal);
  const unlocked = useAppStore((state) => state.badges);
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <Modal title={t("badges.title")} subtitle={t("badges.subtitle")} onClose={closeModal} testId="badges-modal">
      <ul className="flex flex-col gap-3">
        {BADGES.map((badge, index) => {
          const isUnlocked = unlocked.includes(badge.id);
          const open = openId === badge.id;
          return (
            <motion.li
              key={badge.id}
              custom={index}
              variants={listItemVariants}
              initial="hidden"
              animate="show"
              data-testid={`badge-${badge.id}`}
              data-unlocked={isUnlocked}
              className="rounded-3xl well p-3"
            >
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : badge.id)}
                className="flex w-full items-center gap-3 text-left"
              >
                <motion.span
                  animate={isUnlocked ? { rotate: [0, -6, 6, 0] } : undefined}
                  transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.5 }}
                >
                  <BadgeMedal id={badge.id} size={56} locked={!isUnlocked} />
                </motion.span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-extrabold">
                    {isUnlocked ? t(`badges.items.${badge.id}.name`) : "???"}
                  </span>
                  <span className="block text-xs font-bold text-muted">
                    {isUnlocked ? t("badges.unlocked") : t("badges.locked")}
                  </span>
                </span>
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={springs.soft}
                    className="overflow-hidden"
                  >
                    <p className="px-1 pt-3 text-sm text-muted">
                      <b className="text-ink">{t("badges.howTo")}: </b>
                      {t(`badges.items.${badge.id}.desc`)}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          );
        })}
      </ul>
    </Modal>
  );
}
