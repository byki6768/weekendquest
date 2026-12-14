"use client";

import { motion } from "framer-motion";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import { FIT_XP } from "@/lib/xp";
import { useAppStore } from "@/store/useAppStore";

/** "Did this quest suit you?" under a stamped ticket. The answers feed the best-fit ranking on My Traits. */
export function FitFeedback({ stampId }: { stampId: string }) {
  const { t } = useT();
  const fit = useAppStore((state) => state.stamps.find((stamp) => stamp.id === stampId)?.fit);
  const rateStamp = useAppStore((state) => state.rateStamp);
  const navigate = useAppStore((state) => state.navigate);

  const options = [
    { id: "match" as const, icon: ThumbsUp, label: t("report.fitMatch"), tone: "bg-mint/40 text-ink" },
    { id: "miss" as const, icon: ThumbsDown, label: t("report.fitMiss"), tone: "bg-lavender text-ink" },
  ];

  return (
    <section className="surface mt-3 p-4" aria-label={t("report.fitTitle")} data-testid="fit-feedback">
      <p className="text-sm font-extrabold">{t("report.fitTitle")}</p>
      <p className="mb-3 text-xs text-muted">{t("report.fitHint", { xp: FIT_XP })}</p>
      <div className="flex gap-2">
        {options.map(({ id, icon: Icon, label, tone }) => (
          <motion.button
            key={id}
            type="button"
            data-testid={`fit-${id}`}
            aria-pressed={fit === id}
            onClick={() => rateStamp(stampId, id)}
            whileTap={{ scale: 0.95 }}
            transition={springs.snappy}
            className={cn(
              "flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-3 text-sm font-extrabold",
              fit === id ? cn(tone, "ring-2 ring-violet/60") : "paper text-muted",
            )}
          >
            <Icon size={18} aria-hidden />
            {label}
          </motion.button>
        ))}
      </div>
      {fit && (
        <motion.button
          type="button"
          data-testid="fit-open-traits"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => navigate("traits")}
          className="mt-3 min-h-11 w-full text-center text-xs font-bold text-violet underline underline-offset-2"
        >
          {t("report.fitSeeTraits")}
        </motion.button>
      )}
    </section>
  );
}
