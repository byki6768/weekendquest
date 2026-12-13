"use client";

import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, Bookmark, Check, Clock, Flame, Lightbulb, Wallet } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { useActiveQuest } from "@/hooks/useActiveQuest";
import { usePhoto } from "@/hooks/usePhoto";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";
import { listItemVariants, springs } from "@/lib/motion/presets";
import { CHECKLIST_COMPLETE_XP, CHECK_XP, xpClaimKey } from "@/lib/xp";
import { useAppStore } from "@/store/useAppStore";
import { QuestPhoto } from "./QuestPhoto";
import { TearTicket } from "./TearTicket";

/** S06 - Quest guide: parallax photo header, 3-step guide, interactive checklist and the tear-off ticket. */
const PROVIDER_NAMES = { unsplash: "Unsplash", pexels: "Pexels" } as const;

export function ReportScreen() {
  const { t } = useT();
  const quest = useActiveQuest();
  const layout = useAppStore((state) => state.resolvedLayout);
  const navigate = useAppStore((state) => state.navigate);
  const toggleSaved = useAppStore((state) => state.toggleSaved);
  const claimXp = useAppStore((state) => state.claimXp);
  const pushToast = useAppStore((state) => state.pushToast);
  const isSaved = useAppStore((state) => state.savedQuests.some((saved) => saved.id === state.activeQuestId));
  const scrollRef = useRef<HTMLDivElement>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const { photo } = usePhoto(quest?.photoQuery, layout === "mobile_landscape" ? "landscape" : "portrait");

  const { scrollY } = useScroll({ container: scrollRef });
  const photoY = useTransform(scrollY, [0, 300], [0, 90]);
  const photoScale = useTransform(scrollY, [-120, 0], [1.25, 1]);

  if (!quest) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <RippleButton onClick={() => navigate("lobby")}>{t("suggestions.toLobby")}</RippleButton>
      </div>
    );
  }

  const toggleItem = (index: number) => {
    const key = `${quest.id}:${index}`;
    const turningOn = !checked[key];
    setChecked((prev) => ({ ...prev, [key]: turningOn }));
    if (!turningOn) return;
    // XP is granted once per item (and once for the whole list) per quest per day.
    const gotItem = claimXp(xpClaimKey("check", quest.id, String(index)), CHECK_XP, true);
    const allDone = quest.checklist.every((_, i) => i === index || checked[`${quest.id}:${i}`]);
    const gotBonus = allDone && claimXp(xpClaimKey("checkAll", quest.id), CHECKLIST_COMPLETE_XP, true);
    if (gotBonus) pushToast("toast.checklistDone", { xp: (gotItem ? CHECK_XP : 0) + CHECKLIST_COMPLETE_XP }, "success");
    else if (gotItem) pushToast("toast.xpGain", { xp: CHECK_XP }, "success");
  };

  const doneCount = quest.checklist.filter((_, index) => checked[`${quest.id}:${index}`]).length;
  const progress = quest.checklist.length > 0 ? doneCount / quest.checklist.length : 0;
  const wide = layout === "mobile_landscape";

  const header = (
    <div className={cn("relative overflow-hidden", wide ? "h-40 rounded-3xl" : "h-60 shrink-0")} data-testid="report-photo">
      <motion.div className="absolute inset-0" style={{ y: photoY, scale: photoScale }}>
        <QuestPhoto photo={photo} category={quest.category} className="h-full w-full" priority />
      </motion.div>
      <div className="absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-black/10" aria-hidden />
      <button
        type="button"
        data-testid="back-button"
        aria-label={t("report.back")}
        onClick={() => navigate("suggestions")}
        className="absolute top-3 left-3 flex size-11 items-center justify-center rounded-full bg-white/90 shadow-soft"
      >
        <ArrowLeft size={20} aria-hidden />
      </button>
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <h1 className="text-2xl leading-tight font-extrabold drop-shadow" data-testid="report-title">
          {quest.title}
        </h1>
        <p className="mt-1 text-sm text-white/90">{quest.summary}</p>
      </div>
    </div>
  );

  const credit = (
    <p className="text-center text-[11px] text-muted" data-testid="photo-credit">
      {photo ? (
        <>
          <a href={photo.photographerUrl} target="_blank" rel="noreferrer" className="underline">
            {t("report.credit", { name: photo.photographerName, provider: PROVIDER_NAMES[photo.provider] })}
          </a>
          {" · "}
          <a href={photo.providerUrl} target="_blank" rel="noreferrer" className="underline">
            {t("report.providedBy", { provider: PROVIDER_NAMES[photo.provider] })}
          </a>
        </>
      ) : (
        t("report.photoPlaceholder")
      )}
    </p>
  );

  const facts = (
    <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
      {[
        { Icon: Clock, label: t("report.duration"), value: quest.duration },
        { Icon: Wallet, label: t("report.budget"), value: quest.budget },
        { Icon: Flame, label: t("report.vibe"), value: String(quest.vibeScore) },
      ].map(({ Icon, label, value }) => (
        <div key={label} className="surface flex flex-col items-center gap-1 p-3">
          <Icon size={18} className="text-sunset" aria-hidden />
          <span className="text-[11px] text-muted">{label}</span>
          <span>{value}</span>
        </div>
      ))}
    </div>
  );

  const saveButton = (
    <motion.button
      type="button"
      data-testid="save-quest"
      aria-pressed={isSaved}
      whileTap={{ scale: 0.96 }}
      transition={springs.soft}
      onClick={() => toggleSaved(quest)}
      className={cn(
        "relative flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-extrabold shadow-soft transition-colors",
        isSaved ? "paper text-ink" : "gloss bg-linear-to-r from-sunset to-coral text-white",
      )}
    >
      <motion.span key={String(isSaved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={springs.bouncy} className="flex">
        <Bookmark size={18} fill={isSaved ? "currentColor" : "none"} aria-hidden />
      </motion.span>
      {isSaved ? t("report.saved") : t("report.save")}
    </motion.button>
  );

  const steps = (
    <section className="surface p-4" aria-label={t("report.steps")}>
      <h2 className="mb-3 text-base font-extrabold">{t("report.steps")}</h2>
      <ol className="flex flex-col gap-3">
        {quest.steps.map((step, index) => (
          <motion.li
            key={step}
            custom={index}
            variants={listItemVariants}
            initial="hidden"
            animate="show"
            className="flex items-start gap-3"
            data-testid="report-step"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sunset text-sm font-black text-white">
              {index + 1}
            </span>
            <p className="pt-0.5 text-sm">{step}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  );

  const checklist = (
    <section className="surface p-4" aria-label={t("report.checklist")}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-base font-extrabold">{t("report.checklist")}</h2>
        <span className="text-xs font-bold text-muted" data-testid="checklist-progress">
          {t("report.checklistProgress", { done: doneCount, total: quest.checklist.length })}
        </span>
      </div>
      <div className="mb-3 h-2 overflow-hidden rounded-full well">
        <motion.div
          className="h-full rounded-full bg-mint"
          animate={{ width: `${progress * 100}%` }}
          transition={springs.soft}
        />
      </div>
      <ul className="flex flex-col gap-2">
        {quest.checklist.map((item, index) => {
          const key = `${quest.id}:${index}`;
          const on = Boolean(checked[key]);
          return (
            <li key={item}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                data-testid="checklist-item"
                onClick={() => toggleItem(index)}
                className="flex min-h-11 w-full items-center gap-3 rounded-2xl well px-3 py-2 text-left text-sm"
              >
                <motion.span
                  animate={{ scale: on ? [1, 1.25, 1] : 1, backgroundColor: on ? "#78CFBD" : "#FFFFFF" }}
                  transition={{ duration: 0.3 }}
                  className="flex size-6 shrink-0 items-center justify-center rounded-lg border-2 border-slate-300 text-white"
                  style={{ borderColor: on ? "#78CFBD" : undefined }}
                >
                  {on && (
                    <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={springs.bouncy}>
                      <Check size={16} strokeWidth={3.5} aria-hidden />
                    </motion.span>
                  )}
                </motion.span>
                <span className={cn("transition-colors", on && "text-muted line-through")}>{item}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  const tip = (
    <section className="flex items-start gap-3 rounded-3xl bg-sun p-4" aria-label={t("report.tip")}>
      <Lightbulb size={22} className="mt-0.5 shrink-0 text-sunset" aria-hidden />
      <div>
        <h2 className="text-sm font-extrabold">{t("report.tip")}</h2>
        <p className="mt-1 text-sm">{quest.moodTip}</p>
      </div>
    </section>
  );

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto overscroll-contain" data-testid="report-scroll">
      <div className={cn("mx-auto w-full", wide ? "max-w-5xl px-4 py-3" : "max-w-xl")}>
        {wide ? (
          <>
            {header}
            <div className="mt-4 grid grid-cols-2 gap-5">
              <div className="flex flex-col gap-4">
                {credit}
                {facts}
                {saveButton}
                {steps}
              </div>
              <div className="flex flex-col gap-4">
                {checklist}
                {tip}
                <TearTicket quest={quest} />
              </div>
            </div>
          </>
        ) : (
          <>
            {header}
            <div className="flex flex-col gap-4 px-4 pt-3 pb-8">
              {credit}
              {facts}
              {saveButton}
              {steps}
              {checklist}
              {tip}
              <TearTicket quest={quest} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
