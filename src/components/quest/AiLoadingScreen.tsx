"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sun } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { useT } from "@/hooks/useT";
import { recordSearch } from "@/lib/authClient";
import { requestQuests } from "@/lib/questClient";
import { QUEST_CATEGORY_IDS } from "@/lib/categories";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";

const MIN_DISPLAY_MS = 2300;

/** S04 - Warm Shimmer skeleton cards while the AI (or the curated fallback) prepares suggestions. */
export function AiLoadingScreen() {
  const { t, lang } = useT();
  const [hint, setHint] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setHint((value) => (value + 1) % 3), 1100);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const state = useAppStore.getState();
    const category = state.selectedCategory ?? QUEST_CATEGORY_IDS[Math.floor(Math.random() * QUEST_CATEGORY_IDS.length)];
    const startedAt = Date.now();
    let cancelled = false;

    requestQuests(
      {
        category,
        mbti: state.profile?.mbti ?? "ENFP",
        energy: state.energy,
        timeframe: state.timeframe,
        lang,
      },
      controller.signal,
    )
      .then(async (result) => {
        const wait = Math.max(0, MIN_DISPLAY_MS - (Date.now() - startedAt));
        await new Promise((resolve) => window.setTimeout(resolve, wait));
        if (cancelled) return;
        const store = useAppStore.getState();
        store.setQuests(result.quests, result.source);
        void recordSearch({
          category,
          timeframe: state.timeframe,
          energy: state.energy,
          source: result.source,
          quests: result.quests,
        });
        store.navigate("suggestions");
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // `lang` is intentionally read once per attempt: switching language mid-load should not restart the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return (
    <div className="mx-auto flex h-full w-full max-w-xl flex-col items-center gap-6 overflow-y-auto px-4 pt-6 pb-8" data-testid="ai-loading">
      <div className="relative flex size-28 items-center justify-center">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-sun"
          animate={{ scale: [1, 1.25, 1], opacity: [0.9, 0.4, 0.9] }}
          transition={{ duration: 2.2, repeat: Infinity }}
        />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
          className="relative text-sunset"
        >
          <Sun size={64} strokeWidth={2.2} aria-hidden />
        </motion.div>
      </div>

      <div className="text-center">
        <h1 className="text-xl font-extrabold">{failed ? t("loading.error") : t("loading.title")}</h1>
        <div className="mt-1 h-6" aria-live="polite">
          <AnimatePresence mode="wait">
            {!failed && (
              <motion.p
                key={hint}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="text-sm font-semibold text-muted"
              >
                {t(`loading.hint${hint + 1}`)}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {!failed ? (
        <div className="h-2 w-full max-w-sm overflow-hidden rounded-full bg-line" role="progressbar" aria-label={t("common.loading")}>
          <motion.div
            className="h-full rounded-full bg-linear-to-r from-sunset to-coral"
            initial={{ width: "4%" }}
            animate={{ width: "92%" }}
            transition={{ duration: MIN_DISPLAY_MS / 1000, ease: "easeOut" }}
          />
        </div>
      ) : (
        <RippleButton
          onClick={() => {
            setFailed(false);
            setAttempt((value) => value + 1);
          }}
        >
          {t("common.retry")}
        </RippleButton>
      )}

      <div className="flex w-full flex-col gap-3">
        {[0, 1, 2].map((index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springs.soft, delay: index * 0.1 }}
            className="surface flex gap-3 p-3"
          >
            <div className="shimmer size-20 shrink-0 rounded-2xl" />
            <div className="flex flex-1 flex-col justify-center gap-2.5">
              <div className="shimmer h-4 w-3/4 rounded-full" />
              <div className="shimmer h-3 w-full rounded-full" />
              <div className="shimmer h-3 w-1/2 rounded-full" />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
