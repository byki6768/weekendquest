"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { useCountUp } from "@/hooks/useCountUp";
import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID, QUEST_CATEGORY_IDS, cardGradient } from "@/lib/categories";
import { springs } from "@/lib/motion/presets";
import { levelFromXp } from "@/lib/xp";
import type { Lang, Stamp } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { CategoryIcon } from "@/components/wallet/CategoryIcon";
import { StampArt } from "./StampArt";

const LOCALES: Record<Lang, string> = { en: "en-US", ko: "ko-KR", ja: "ja-JP" };

export function formatStampDate(iso: string, lang: Lang): string {
  return new Date(iso).toLocaleDateString(LOCALES[lang], { year: "numeric", month: "short", day: "numeric" });
}

function Stat({ label, value }: { label: string; value: number }) {
  const shown = useCountUp(value);
  return (
    <div className="flex-1 rounded-2xl well px-3 py-3 text-center">
      <p className="text-2xl font-black tabular-nums">{shown}</p>
      <p className="text-[11px] font-bold text-muted">{label}</p>
    </div>
  );
}

/** Animated bar chart: XP earned per category. */
function XpChart({ stamps }: { stamps: Stamp[] }) {
  const { t } = useT();
  const totals = useMemo(
    () =>
      QUEST_CATEGORY_IDS.map((id) => ({
        id,
        xp: stamps.filter((stamp) => stamp.category === id).reduce((sum, stamp) => sum + stamp.xp, 0),
      })),
    [stamps],
  );
  const max = Math.max(1, ...totals.map((item) => item.xp));
  return (
    <section aria-label={t("passport.chartTitle")} className="rounded-2xl well p-4">
      <h3 className="mb-3 text-sm font-extrabold">{t("passport.chartTitle")}</h3>
      {stamps.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">{t("passport.noData")}</p>
      ) : (
        <div className="flex h-28 items-end justify-between gap-2">
          {totals.map((item, index) => (
            <div key={item.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] font-bold text-muted tabular-nums">{item.xp > 0 ? item.xp : ""}</span>
              <motion.div
                className="w-full rounded-t-xl"
                style={{ background: cardGradient(CATEGORY_BY_ID[item.id]) }}
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(item.xp > 0 ? 12 : 4, (item.xp / max) * 70)}%` }}
                transition={{ ...springs.soft, delay: index * 0.06 }}
              />
              <span className="text-muted">
                <CategoryIcon id={item.id} size={14} animated={false} />
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function StampCard({ stamp, index }: { stamp: Stamp; index: number }) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const date = formatStampDate(stamp.stampedAt, lang);
  return (
    <motion.li
      layout
      initial={{ scale: 1.7, opacity: 0, rotate: -20 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ ...springs.stamp, delay: Math.min(index, 6) * 0.07 }}
      className="rounded-3xl paper p-3 shadow-soft"
      data-testid="stamp-item"
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full flex-col items-center gap-1"
      >
        <motion.div style={{ rotate: -6 + (index % 3) * 4 }}>
          <StampArt category={stamp.category} dateText={date} size={118} />
        </motion.div>
        <span className="flex items-center gap-1 text-xs font-extrabold">
          <span className="line-clamp-1 max-w-32">{stamp.title}</span>
          <motion.span animate={{ rotate: open ? 180 : 0 }}>
            <ChevronDown size={14} aria-hidden />
          </motion.span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.dl
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={springs.soft}
            className="overflow-hidden text-center text-xs text-muted"
          >
            <div className="pt-2">
              <dd>{t("passport.stampedOn", { date })}</dd>
              <dd className="font-bold text-ink">
                {t("passport.xpEarned")}: +{stamp.xp}
              </dd>
            </div>
          </motion.dl>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export function PassportModal() {
  const { t } = useT();
  const closeModal = useAppStore((state) => state.closeModal);
  const stamps = useAppStore((state) => state.stamps);
  const xp = useAppStore((state) => state.xp);

  return (
    <Modal title={t("passport.title")} subtitle={t("passport.subtitle")} onClose={closeModal} testId="passport-modal">
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <Stat label={t("passport.statStamps")} value={stamps.length} />
          <Stat label={t("passport.statXp")} value={xp} />
          <Stat label={t("passport.statLevel")} value={levelFromXp(xp)} />
        </div>
        <XpChart stamps={stamps} />
        {stamps.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-line px-4 py-8 text-center">
            <motion.div
              animate={{ rotate: [0, -6, 6, 0], scale: [1, 1.05, 1] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="flex size-20 items-center justify-center rounded-full border-4 border-dashed border-line text-3xl text-muted"
            >
              ?
            </motion.div>
            <p className="max-w-60 text-sm font-semibold text-muted" data-testid="passport-empty">
              {t("passport.empty")}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3" data-testid="stamp-list">
            {stamps.map((stamp, index) => (
              <StampCard key={stamp.id} stamp={stamp} index={index} />
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
