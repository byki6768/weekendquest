"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Plane, Scissors } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { StampArt } from "@/components/gamification/StampArt";
import { formatStampDate } from "@/components/gamification/PassportModal";
import { FitFeedback } from "./FitFeedback";
import { useCountUp } from "@/hooks/useCountUp";
import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID, cardGradient } from "@/lib/categories";
import { themedCategory } from "@/lib/levels";
import { fireConfetti, vibrate } from "@/lib/effects";
import { springs } from "@/lib/motion/presets";
import type { Quest } from "@/lib/types";
import { TICKET_XP } from "@/lib/xp";
import { useAppStore } from "@/store/useAppStore";

const HANDLE = 48;
const TEAR_THRESHOLD = 0.92;

function FloatingXp({ amount }: { amount: number }) {
  const { t } = useT();
  const [target, setTarget] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setTarget(amount), 350);
    return () => window.clearTimeout(timer);
  }, [amount]);
  const value = useCountUp(target, 1);
  return (
    <motion.div
      aria-live="polite"
      data-testid="xp-float"
      className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 rounded-full bg-ink px-4 py-1.5 text-lg font-black text-white shadow-lift"
      initial={{ opacity: 0, y: 20, scale: 0.7 }}
      animate={{ opacity: [0, 1, 1, 0], y: [20, -10, -34, -60], scale: [0.7, 1.15, 1, 1] }}
      transition={{ duration: 2.4, times: [0, 0.2, 0.7, 1] }}
    >
      {t("report.xpGain", { xp: value })}
    </motion.div>
  );
}

/**
 * Feature 3 - Tear-to-Start Boarding Pass.
 * Drag the scissors along the perforation. At >= 92% the ticket tears, a rubber stamp slams down,
 * confetti fires, +150 XP counts up and a stamp is added to the Weekend Stamp Passport.
 */
export function TearTicket({ quest }: { quest: Quest }) {
  const { t, lang } = useT();
  const existingStamp = useAppStore((state) => state.stamps.find((stamp) => stamp.questId === quest.id));
  const alreadyStamped = existingStamp !== undefined;
  const openModal = useAppStore((state) => state.openModal);

  const trackRef = useRef<HTMLDivElement>(null);
  const maxRef = useRef(0);
  const x = useMotionValue(0);
  const [done, setDone] = useState(false);
  const [showXp, setShowXp] = useState(false);
  const [stampDate] = useState(() => new Date().toISOString());

  const progress = useTransform(x, (value) => (maxRef.current > 0 ? Math.min(1, Math.max(0, value / maxRef.current)) : 0));
  const stubRotate = useTransform(progress, [0, 1], [0, 5]);
  const stubY = useTransform(progress, [0, 1], [0, 6]);
  const cutWidth = useTransform(x, (value) => value + HANDLE / 2);

  const theme = useAppStore((state) => state.cardTheme);
  const category = themedCategory(CATEGORY_BY_ID[quest.category], theme);
  const torn = done || alreadyStamped;

  useEffect(() => {
    const element = trackRef.current;
    if (!element) return;
    const measure = () => {
      maxRef.current = Math.max(0, element.clientWidth - HANDLE);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const complete = useCallback(() => {
    if (done || alreadyStamped) return;
    setDone(true);
    animate(x, maxRef.current, springs.snappy);
    vibrate([60, 40, 120]);
    setShowXp(true);
    void fireConfetti({ x: 0.5, y: 0.55 }, 140);

    const store = useAppStore.getState();
    const isFirstTicket = store.stamps.length === 0;
    store.addStamp({
      id: `stamp-${Date.now()}`,
      questId: quest.id,
      title: quest.title,
      category: quest.category,
      day: quest.day,
      stampedAt: stampDate,
      xp: TICKET_XP,
    });
    store.pushToast("toast.stamped");
    // Let the stamp slam and confetti play before XP / badge overlays take over the screen.
    window.setTimeout(() => {
      const latest = useAppStore.getState();
      latest.addXp(TICKET_XP);
      if (isFirstTicket) latest.unlockBadge("weekendPioneer");
    }, 1700);
  }, [alreadyStamped, done, quest, stampDate, x]);

  const stampedDate = formatStampDate(existingStamp?.stampedAt ?? stampDate, lang);

  return (
    <section aria-label={t("report.ticketTitle")} className="relative" data-testid="ticket" data-torn={torn}>
      <AnimatePresence>{showXp && <FloatingXp amount={TICKET_XP} />}</AnimatePresence>

      {/* Top half: boarding pass body */}
      <motion.div
        className="relative overflow-hidden rounded-t-3xl paper p-4 shadow-soft"
        animate={done ? { y: [0, 6, 0] } : undefined}
        transition={{ delay: 0.25, duration: 0.35 }}
      >
        <div className="absolute inset-x-0 top-0 h-2" style={{ background: cardGradient(category) }} aria-hidden />
        <p className="pt-1 text-[11px] font-extrabold tracking-[0.2em] text-muted uppercase">{t("report.ticketTitle")}</p>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex-1">
            <p className="text-[11px] font-bold text-muted">{t("report.ticketFrom")}</p>
            <p className="text-lg font-black">{t(`suggestions.days.${quest.day}`)}</p>
          </div>
          <Plane size={22} className="rotate-90 text-sunset" aria-hidden />
          <div className="flex-1 text-right">
            <p className="text-[11px] font-bold text-muted">{t(`categories.${quest.category}.name`)}</p>
            <p className="line-clamp-1 text-lg font-black">{quest.title}</p>
          </div>
        </div>
        <p className="mt-2 text-[11px] font-bold text-muted">
          {t("report.ticketPass")} {quest.id.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 10)}
        </p>
      </motion.div>

      {/* Perforation + scissors slider */}
      <div className="relative paper px-3 shadow-soft" style={{ height: 56 }}>
        <span aria-hidden className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-canvas" />
        <span aria-hidden className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-canvas" />
        <div ref={trackRef} className="relative mx-3 h-full" data-testid="tear-track">
          <div aria-hidden className="absolute inset-x-0 top-1/2 border-t-[3px] border-dotted border-slate-300" />
          {!torn && (
            <motion.div
              aria-hidden
              className="absolute top-1/2 left-0 h-[3px] -translate-y-1/2 rounded-full bg-coral"
              style={{ width: cutWidth }}
            />
          )}
          {torn ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="rounded-full bg-mint px-3 py-1 text-xs font-extrabold text-white">
                {alreadyStamped && !done ? t("report.ticketAlready") : t("report.ticketTorn")}
              </span>
            </div>
          ) : (
            <motion.button
              type="button"
              role="slider"
              data-testid="tear-handle"
              aria-label={t("report.handle")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={0}
              drag="x"
              dragConstraints={trackRef}
              dragElastic={0}
              dragMomentum={false}
              style={{ x, width: HANDLE, height: HANDLE, touchAction: "none" }}
              onDragEnd={() => {
                if (progress.get() >= TEAR_THRESHOLD) complete();
                else animate(x, 0, springs.bouncy);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  complete();
                }
              }}
              whileTap={{ scale: 1.1 }}
              className="absolute top-1/2 left-0 -mt-6 flex cursor-grab items-center justify-center rounded-full bg-coral text-white shadow-lift active:cursor-grabbing"
            >
              <Scissors size={22} aria-hidden />
            </motion.button>
          )}
        </div>
      </div>

      {/* Bottom half (stub): falls away when the ticket tears */}
      <motion.div
        className="relative origin-top-left overflow-hidden rounded-b-3xl paper p-4 shadow-soft"
        style={{ rotate: done ? undefined : stubRotate, y: done ? undefined : stubY }}
        animate={done ? { y: 120, x: 24, rotate: 12, opacity: 0 } : { opacity: 1 }}
        transition={done ? { duration: 0.7, ease: "easeIn", delay: 0.1 } : undefined}
        data-testid="ticket-stub"
      >
        <div className="flex items-center gap-3">
          <div
            aria-hidden
            className="h-9 flex-1 rounded"
            style={{
              background:
                "repeating-linear-gradient(90deg,#1E293B 0 2px,transparent 2px 5px,#1E293B 5px 6px,transparent 6px 10px)",
              opacity: 0.8,
            }}
          />
        </div>
        <p className="mt-2 text-center text-xs font-semibold text-muted">{t("report.ticketHint")}</p>
      </motion.div>

      {/* Rubber stamp slam */}
      {torn && (
        <motion.div
          aria-hidden
          data-testid="stamp-slam"
          className="pointer-events-none absolute top-1 right-4 z-10 mix-blend-multiply"
          initial={done ? { scale: 2.4, rotate: -22, opacity: 0 } : { scale: 1, rotate: -6, opacity: 0.9 }}
          animate={{ scale: 1, rotate: -6, opacity: 0.92 }}
          transition={{ ...springs.stamp, opacity: { duration: 0.12 } }}
        >
          <StampArt category={quest.category} dateText={stampedDate} size={132} />
        </motion.div>
      )}

      {torn && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: done ? 1.1 : 0 }} className="mt-3">
          <RippleButton data-testid="open-passport" variant="soft" className="w-full" onClick={() => openModal("passport")}>
            {t("report.openPassport")}
          </RippleButton>
        </motion.div>
      )}

      {torn && existingStamp && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: done ? 1.4 : 0.1 }}>
          <FitFeedback stampId={existingStamp.id} />
        </motion.div>
      )}
    </section>
  );
}
