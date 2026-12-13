"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { RippleButton } from "@/components/common/RippleButton";
import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID, cardGradient } from "@/lib/categories";
import { themedCategory } from "@/lib/levels";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";

/** Saved Pocket: everything the user liked with a right swipe. */
export function PocketModal() {
  const { t } = useT();
  const closeModal = useAppStore((state) => state.closeModal);
  const saved = useAppStore((state) => state.savedQuests);
  const theme = useAppStore((state) => state.cardTheme);
  const removeSaved = useAppStore((state) => state.removeSaved);
  const setActiveQuest = useAppStore((state) => state.setActiveQuest);
  const navigate = useAppStore((state) => state.navigate);

  const inspect = (id: string) => {
    setActiveQuest(id);
    closeModal();
    navigate("report");
  };

  return (
    <Modal title={t("suggestions.pocket")} onClose={closeModal} testId="pocket-modal">
      {saved.length === 0 ? (
        <p className="py-8 text-center text-sm font-semibold text-muted" data-testid="pocket-empty">
          {t("suggestions.pocketEmpty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {saved.map((quest) => (
              <motion.li
                key={quest.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -60, height: 0, marginBottom: -12 }}
                transition={springs.soft}
                className="flex items-center gap-3 rounded-3xl well p-3"
                data-testid="pocket-item"
              >
                <span
                  className="size-10 shrink-0 rounded-2xl"
                  style={{ background: cardGradient(themedCategory(CATEGORY_BY_ID[quest.category], theme)) }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{quest.title}</span>
                  <span className="block text-xs text-muted">
                    {t(`suggestions.days.${quest.day}`)} · {quest.duration} · {quest.budget}
                  </span>
                </span>
                <RippleButton variant="soft" className="min-h-10 px-3 py-2 text-xs" onClick={() => inspect(quest.id)}>
                  {t("suggestions.inspect")}
                </RippleButton>
                <button
                  type="button"
                  onClick={() => removeSaved(quest.id)}
                  aria-label={t("common.close")}
                  className="flex size-10 items-center justify-center rounded-full text-muted hover:text-coral"
                >
                  <Trash2 size={18} aria-hidden />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Modal>
  );
}
