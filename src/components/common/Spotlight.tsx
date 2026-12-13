"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RippleButton } from "@/components/common/RippleButton";
import { useT } from "@/hooks/useT";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** First-run Spotlight: dims everything except the Gacha button and explains it. */
export function Spotlight() {
  const { t } = useT();
  const hydrated = useAppStore((state) => state.hydrated);
  const seen = useAppStore((state) => state.tutorialSeen);
  const setSeen = useAppStore((state) => state.setTutorialSeen);
  const screen = useAppStore((state) => state.screen);
  const modal = useAppStore((state) => state.modal);
  const layout = useAppStore((state) => state.resolvedLayout);
  const [rect, setRect] = useState<Rect | null>(null);

  const active = hydrated && !seen && screen === "lobby" && modal === null;

  useEffect(() => {
    if (!active) return;
    const locate = () => {
      const target = document.querySelector<HTMLElement>('[data-spotlight="gacha"]');
      if (!target) {
        setRect(null);
        return;
      }
      const stage = document.getElementById("app-stage");
      const a = target.getBoundingClientRect();
      const b = stage?.getBoundingClientRect() ?? { top: 0, left: 0 };
      setRect({ top: a.top - b.top, left: a.left - b.left, width: a.width, height: a.height });
    };
    const timer = window.setTimeout(locate, 900);
    const onResize = () => locate();
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [active, layout]);

  const pad = 8;
  return (
    <AnimatePresence>
      {active && rect && (
        <motion.div
          key="spotlight"
          className="absolute inset-0 z-[60]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-testid="spotlight"
          role="dialog"
          aria-label={t("spotlight.title")}
        >
          <motion.div
            aria-hidden
            className="absolute rounded-3xl"
            initial={{ top: rect.top - 60, left: rect.left - 60, width: rect.width + 120, height: rect.height + 120 }}
            animate={{
              top: rect.top - pad,
              left: rect.left - pad,
              width: rect.width + pad * 2,
              height: rect.height + pad * 2,
            }}
            transition={springs.soft}
            style={{ boxShadow: "0 0 0 9999px rgba(53,61,82,0.5), 0 0 0 3px rgba(255,255,255,0.9)" }}
          />
          <motion.div
            className="absolute right-0 left-0 z-10 mx-auto w-[min(18rem,86%)] rounded-3xl paper p-4 shadow-lift"
            style={{
              top: rect.top > 260 ? undefined : rect.top + rect.height + 20,
              bottom: rect.top > 260 ? `calc(100% - ${rect.top - 20}px)` : undefined,
            }}
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...springs.soft, delay: 0.2 }}
          >
            <p className="text-base font-extrabold">{t("spotlight.title")}</p>
            <p className="mt-1 text-sm text-muted">{t("spotlight.body")}</p>
            <RippleButton data-testid="spotlight-dismiss" className="mt-3 w-full" onClick={setSeen}>
              {t("common.gotIt")}
            </RippleButton>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
