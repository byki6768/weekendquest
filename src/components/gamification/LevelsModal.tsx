"use client";

import { motion } from "framer-motion";
import { Check, Lock } from "lucide-react";
import { HudArt } from "@/components/common/HudArt";
import { Modal } from "@/components/common/Modal";
import { useT } from "@/hooks/useT";
import { CATEGORIES, cardGradient } from "@/lib/categories";
import { cn } from "@/lib/cn";
import {
  CARD_THEMES,
  HUD_ART_TOTAL,
  MAX_TITLE_LEVEL,
  isArtUnlocked,
  isThemeUnlocked,
  ART_UNLOCK_LEVELS,
  themedCategory,
  titleKey,
} from "@/lib/levels";
import { listItemVariants, springs } from "@/lib/motion/presets";
import { BADGE_BONUS_XP, CHECKLIST_COMPLETE_XP, CHECK_XP, SAVE_XP, TICKET_XP, levelFromXp } from "@/lib/xp";
import { useAppStore } from "@/store/useAppStore";

const EARN_ROWS = [
  { id: "ticket", xp: TICKET_XP },
  { id: "badge", xp: BADGE_BONUS_XP },
  { id: "save", xp: SAVE_XP },
  { id: "check", xp: CHECK_XP },
  { id: "checkAll", xp: CHECKLIST_COMPLETE_XP },
] as const;

function SectionTitle({ children }: { children: string }) {
  return <h3 className="mt-5 mb-2 text-[13px] font-extrabold tracking-[0.12em] text-muted uppercase">{children}</h3>;
}

/** Level Rewards sheet: current title, how to earn XP, and the card themes / HUD scenes / titles per level. */
export function LevelsModal() {
  const { t } = useT();
  const closeModal = useAppStore((state) => state.closeModal);
  const xp = useAppStore((state) => state.xp);
  const cardTheme = useAppStore((state) => state.cardTheme);
  const hudArt = useAppStore((state) => state.hudArt);
  const setCardTheme = useAppStore((state) => state.setCardTheme);
  const setHudArt = useAppStore((state) => state.setHudArt);
  const level = levelFromXp(xp);
  const pinnedValid = hudArt !== null && isArtUnlocked(hudArt, level);

  return (
    <Modal title={t("levels.title")} subtitle={t("levels.subtitle")} onClose={closeModal} testId="levels-modal">
      <div className="flex items-center gap-3 rounded-3xl bg-linear-to-br from-sun to-lavender/60 p-4">
        <span className="flex h-10 min-w-14 items-center justify-center rounded-full bg-linear-to-br from-sunset to-coral px-3 text-sm font-extrabold text-white shadow-soft">
          {t("hud.level", { level })}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold tracking-[0.12em] text-muted uppercase">{t("levels.current")}</p>
          <p className="truncate text-lg font-extrabold" data-testid="levels-current-title">
            {t(titleKey(level))}
          </p>
        </div>
      </div>

      <SectionTitle>{t("levels.earnTitle")}</SectionTitle>
      <ul className="flex flex-col gap-1.5 rounded-3xl well p-3">
        {EARN_ROWS.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3 text-sm">
            <span>{t(`levels.earn.${row.id}`)}</span>
            <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-sunset">
              {t("levels.xpValue", { xp: row.xp })}
            </span>
          </li>
        ))}
      </ul>

      <SectionTitle>{t("levels.themesTitle")}</SectionTitle>
      <ul className="grid grid-cols-2 gap-2.5">
        {CARD_THEMES.map((theme, index) => {
          const unlocked = isThemeUnlocked(theme.id, level);
          const active = cardTheme === theme.id;
          return (
            <motion.li key={theme.id} custom={index} variants={listItemVariants} initial="hidden" animate="show">
              <button
                type="button"
                data-testid={`theme-${theme.id}`}
                data-unlocked={unlocked}
                aria-pressed={active}
                disabled={!unlocked}
                onClick={() => setCardTheme(theme.id)}
                className={cn(
                  "relative flex min-h-11 w-full flex-col gap-2 rounded-3xl well p-2.5 text-left ring-2 transition-shadow",
                  active ? "ring-violet" : "ring-transparent",
                  !unlocked && "opacity-60",
                )}
              >
                <span className="flex h-9 overflow-hidden rounded-2xl">
                  {CATEGORIES.map((category) => (
                    <span
                      key={category.id}
                      className="h-full flex-1"
                      style={{ background: cardGradient(themedCategory(category, theme.id)) }}
                    />
                  ))}
                </span>
                <span className="flex items-center justify-between gap-1 text-xs font-extrabold">
                  <span className="truncate">{t(`levels.themes.${theme.id}`)}</span>
                  {!unlocked ? (
                    <span className="flex shrink-0 items-center gap-0.5 text-muted">
                      <Lock size={12} aria-hidden /> {t("levels.lockedAt", { level: theme.unlockLevel })}
                    </span>
                  ) : active ? (
                    <span className="flex shrink-0 items-center gap-0.5 text-violet">
                      <Check size={13} aria-hidden /> {t("levels.inUse")}
                    </span>
                  ) : null}
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>

      <SectionTitle>{t("levels.scenesTitle")}</SectionTitle>
      <button
        type="button"
        data-testid="art-random"
        aria-pressed={!pinnedValid}
        onClick={() => setHudArt(null)}
        className={cn(
          "mb-2.5 flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl well px-3.5 text-left text-xs ring-2",
          !pinnedValid ? "ring-violet" : "ring-transparent",
        )}
      >
        <span>
          <b className="text-sm">{t("levels.random")}</b>
          <span className="block text-muted">{t("levels.randomHint")}</span>
        </span>
        {!pinnedValid && <Check size={16} className="text-violet" aria-hidden />}
      </button>
      <ul className="grid grid-cols-4 gap-2">
        {Array.from({ length: HUD_ART_TOTAL }, (_, index) => {
          const unlocked = isArtUnlocked(index, level);
          const active = pinnedValid && hudArt === index;
          return (
            <li key={index}>
              <button
                type="button"
                data-testid={`art-${index + 1}`}
                data-unlocked={unlocked}
                aria-pressed={active}
                aria-label={unlocked ? `${index + 1}` : `${index + 1} - ${t("levels.lockedAt", { level: ART_UNLOCK_LEVELS[index] })}`}
                disabled={!unlocked}
                onClick={() => setHudArt(index)}
                className={cn(
                  "relative block aspect-[5/4] w-full overflow-hidden rounded-2xl ring-2 ring-offset-1 ring-offset-white",
                  active ? "ring-violet" : "ring-transparent",
                )}
              >
                <HudArt index={index} className={cn("h-full w-full", !unlocked && "blur-[3px] grayscale")} />
                {!unlocked && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-white/55 text-[10px] font-extrabold text-ink">
                    <Lock size={14} aria-hidden />
                    {t("levels.lockedAt", { level: ART_UNLOCK_LEVELS[index] })}
                  </span>
                )}
                {active && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={springs.bouncy}
                    className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-violet text-white"
                  >
                    <Check size={12} strokeWidth={3.5} aria-hidden />
                  </motion.span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <SectionTitle>{t("levels.titlesTitle")}</SectionTitle>
      <ol className="flex flex-col gap-1.5">
        {Array.from({ length: MAX_TITLE_LEVEL }, (_, index) => {
          const value = index + 1;
          const reached = level >= value;
          const current = Math.min(level, MAX_TITLE_LEVEL) === value;
          return (
            <li
              key={value}
              data-testid={`title-row-${value}`}
              data-reached={reached}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-2 text-sm",
                current ? "bg-sun font-extrabold" : "well",
                !reached && "text-muted",
              )}
            >
              <span className="w-12 shrink-0 text-xs font-extrabold tabular-nums">{t("hud.level", { level: value })}</span>
              <span className="min-w-0 flex-1 truncate">{reached ? t(titleKey(value)) : "???"}</span>
              {!reached && <Lock size={14} aria-hidden />}
              {current && <Check size={16} className="text-sunset" aria-hidden />}
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}
