"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Fingerprint, UserRound } from "lucide-react";
import { useCountUp } from "@/hooks/useCountUp";
import { useHudArt } from "@/hooks/useHudArt";
import { useT } from "@/hooks/useT";
import { LANG_SHORT } from "@/i18n";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import { LANGS } from "@/lib/types";
import { titleKey } from "@/lib/levels";
import { FitText } from "./FitText";
import { LogoMark, Wordmark } from "./BrandLogo";
import { HudPhotoSwitcher } from "./HudPhotoSwitcher";
import { HudArt } from "./HudArt";
import { XP_PER_LEVEL, levelFromXp, xpIntoLevel, xpToNextLevel } from "@/lib/xp";
import { useAppStore } from "@/store/useAppStore";

/**
 * Brand lockup. `lg` is the 2x hero size (80px mark) used on portrait and desktop; `md` is the 1.4x size that
 * still fits the slim landscape header.
 */
export function BrandMark({
  size = "lg",
  className,
  iconOnly = false,
}: {
  size?: "lg" | "md";
  className?: string;
  /** Hides the wordmark visually (it stays readable by screen readers) when the header is crowded. */
  iconOnly?: boolean;
}) {
  const { t } = useT();
  const large = size === "lg";
  return (
    <div className={cn("flex min-w-0 items-center", large ? "gap-2 min-[360px]:gap-3" : "gap-2.5", className)} data-testid="brand-mark" data-size={size}>
      <motion.div
        whileHover={{ rotate: -4, scale: 1.04 }}
        transition={springs.soft}
        // The icon gives way first (it shrinks down to 40px) so the "Weekend Quest!" wordmark is never cut off.
        className="min-w-8 shrink"
        style={{ width: large ? 80 : 56 }}
      >
        <LogoMark size={large ? 80 : 56} fluid />
      </motion.div>
      <div className={iconOnly ? "sr-only" : "shrink-0"}>
        <Wordmark name={t("app.name")} size={large ? "clamp(21px, 6.8vw, 29px)" : "21px"} />
      </div>
    </div>
  );
}

/** EN / KO / JA segmented toggle. Switching is an in-memory lookup, so it is instant. */
export function LangToggle({ className }: { className?: string }) {
  const lang = useAppStore((state) => state.lang);
  const setLang = useAppStore((state) => state.setLang);
  const { t } = useT();
  return (
    <div
      role="group"
      aria-label={t("hud.language")}
      className={cn("relative inline-flex rounded-full paper p-1 shadow-soft", className)}
    >
      {LANGS.map((code) => {
        const active = code === lang;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            data-testid={`lang-${code}`}
            onClick={() => setLang(code)}
            className={cn(
              "relative z-10 min-h-8 min-w-8 rounded-full px-1.5 text-xs font-extrabold transition-colors",
              active ? "text-white" : "text-muted",
            )}
          >
            {active && (
              <motion.span
                layoutId="lang-pill"
                className="absolute inset-0 -z-10 rounded-full bg-ink"
                transition={springs.snappy}
              />
            )}
            {LANG_SHORT[code]}
          </button>
        );
      })}
    </div>
  );
}

function LevelBadge({ level, className }: { level: number; className?: string }) {
  const { t } = useT();
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={level}
        initial={{ scale: 0.4, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={springs.bouncy}
        className={cn(
          "flex items-center justify-center rounded-full bg-linear-to-br from-sunset to-coral font-extrabold text-white shadow-soft",
          className,
        )}
        data-testid="level-badge"
      >
        {t("hud.level", { level })}
      </motion.span>
    </AnimatePresence>
  );
}

/**
 * Quest Level HUD. A themed illustration (one of 20, chosen at random on every app start) sits next to the
 * level, a labelled progress bar and the exact XP numbers, so it is clear what the bar means.
 * `large` is the roomy card shown on the lobby; `compact` is the slim row used elsewhere.
 */
export function XpMeter({ className, size = "compact" }: { className?: string; size?: "large" | "compact" }) {
  const xp = useAppStore((state) => state.xp);
  const openModal = useAppStore((state) => state.openModal);
  const { t } = useT();
  const artIndex = useHudArt();
  const level = levelFromXp(xp);
  const title = t(titleKey(level));
  // The whole meter is a button that opens the Level Rewards sheet.
  const openProps = {
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `${t("hud.levelsOpen")}: ${t("hud.level", { level })} ${title}`,
    onClick: () => openModal("levels"),
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openModal("levels");
      }
    },
  };
  const shown = useCountUp(xp);
  const inLevel = xpIntoLevel(xp);
  const percent = (inLevel / XP_PER_LEVEL) * 100;
  const bar = (heightClass: string) => (
    <div className={cn("w-full overflow-hidden rounded-full bg-line", heightClass)} title={t("hud.xpToNext", { xp: xpToNextLevel(xp) })}>
      <motion.div
        className="h-full rounded-full bg-linear-to-r from-mint to-violet"
        animate={{ width: `${percent}%` }}
        transition={springs.soft}
      />
    </div>
  );

  if (size === "large") {
    return (
      <div
        {...openProps}
        className={cn("surface flex cursor-pointer items-stretch gap-3 p-2 pr-4 active:scale-[0.99]", className)}
        data-testid="xp-meter"
        data-size="large"
      >
        <div className="relative w-[96px] shrink-0 overflow-hidden rounded-[18px] ring-1 ring-white/80" data-testid="hud-art">
          <HudPhotoSwitcher fallback={<HudArt index={artIndex} className="animate-drift h-[66px] w-full scale-110" />} />
          <div className="card-finish" aria-hidden />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <FitText max={10} min={8} className="font-extrabold tracking-[0.14em] text-muted uppercase">
                {t("hud.questLevel")}
              </FitText>
              <FitText max={15} min={11} maxLines={2} className="leading-tight font-extrabold" data-testid="level-title">
                {title}
              </FitText>
            </div>
            <LevelBadge level={level} className="h-8 min-w-14 shrink-0 px-3 text-sm" />
          </div>
          {bar("h-3")}
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <p className="text-sm font-extrabold tabular-nums" data-testid="xp-value">
              {t("hud.xpProgress", { xp: inLevelShown(shown), total: XP_PER_LEVEL })}
            </p>
            <p className="text-[11px] font-semibold text-muted">{t("hud.xpToNext", { xp: xpToNextLevel(xp) })}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      {...openProps}
      className={cn("flex cursor-pointer items-center gap-2.5 rounded-full paper py-1.5 pr-4 pl-1.5 shadow-soft", className)}
      data-testid="xp-meter"
      data-size="compact"
    >
      <div className="relative size-9 shrink-0 overflow-hidden rounded-full ring-1 ring-white/80" data-testid="hud-art">
        <HudArt index={artIndex} className="h-full w-full scale-125" />
      </div>
      <LevelBadge level={level} className="h-8 min-w-12 px-2 text-xs" />
      <div className="min-w-0 flex-1">
        <FitText max={11} min={9} className="leading-tight font-extrabold" data-testid="level-title">
          {title}
        </FitText>
        {bar("h-2")}
        <p className="mt-0.5 text-[10px] leading-tight font-bold text-muted tabular-nums" data-testid="xp-value">
          {t("hud.xpProgress", { xp: inLevelShown(shown), total: XP_PER_LEVEL })}
        </p>
      </div>
    </div>
  );
}

/** Animated total XP -> XP inside the current level (what the bar shows). */
function inLevelShown(shownTotal: number) {
  return xpIntoLevel(shownTotal);
}
/** Saved Pocket counter. Hops (Badge Bounce) every time a quest is saved. */
export function PocketButton({ className }: { className?: string }) {
  const count = useAppStore((state) => state.savedQuests.length);
  const bump = useAppStore((state) => state.pocketBump);
  const openModal = useAppStore((state) => state.openModal);
  const { t } = useT();
  return (
    <motion.button
      type="button"
      data-testid="pocket-button"
      aria-label={`${t("hud.pocket")}: ${count}`}
      onClick={() => openModal("pocket")}
      whileTap={{ scale: 0.92 }}
      className={cn("relative flex size-10 items-center justify-center rounded-full paper shadow-soft", className)}
    >
      <motion.span
        key={bump}
        initial={bump === 0 ? false : { scale: 1 }}
        animate={bump === 0 ? undefined : { scale: [1, 1.5, 0.9, 1.12, 1], rotate: [0, -14, 10, -4, 0] }}
        transition={{ duration: 0.6 }}
        className="flex"
      >
        <Bookmark size={18} className="text-ink" aria-hidden />
      </motion.span>
      <motion.span
        key={`count-${count}`}
        initial={{ scale: 0.4 }}
        animate={{ scale: 1 }}
        transition={springs.bouncy}
        data-testid="pocket-count"
        className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-extrabold text-white"
      >
        {count}
      </motion.span>
    </motion.button>
  );
}

/** Opens My Page (account, password and search history). */
export function MyPageButton({ className }: { className?: string }) {
  const navigate = useAppStore((state) => state.navigate);
  const active = useAppStore((state) => state.screen === "mypage");
  const { t } = useT();
  return (
    <motion.button
      type="button"
      data-testid="mypage-button"
      aria-label={t("hud.myPage")}
      aria-current={active ? "page" : undefined}
      onClick={() => navigate(active ? "lobby" : "mypage")}
      whileTap={{ scale: 0.92 }}
      className={cn("flex size-10 items-center justify-center rounded-full paper shadow-soft", active && "ring-2 ring-violet/60", className)}
    >
      <UserRound size={18} className="text-ink" aria-hidden />
    </motion.button>
  );
}

/** Opens My Traits (MBTI and other taste settings). Sits directly left of the My Page button. */
export function TraitsButton({ className }: { className?: string }) {
  const navigate = useAppStore((state) => state.navigate);
  const active = useAppStore((state) => state.screen === "traits");
  const { t } = useT();
  return (
    <motion.button
      type="button"
      data-testid="traits-button"
      aria-label={t("hud.traits")}
      aria-current={active ? "page" : undefined}
      onClick={() => navigate(active ? "lobby" : "traits")}
      whileTap={{ scale: 0.92 }}
      className={cn("flex size-10 items-center justify-center rounded-full paper shadow-soft", active && "ring-2 ring-violet/60", className)}
    >
      <Fingerprint size={18} className="text-ink" aria-hidden />
    </motion.button>
  );
}

/** Portrait / desktop top bar. `large` shows the roomy Quest Level card (lobby only). */
export function TopHud({ large = false, auth = false }: { large?: boolean; auth?: boolean }) {
  if (auth) {
    // Login / sign-up: only the brand and the language switch, so the form has the stage to itself.
    return (
      <header className="flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-1">
        <BrandMark size="lg" />
        <LangToggle />
      </header>
    );
  }
  return (
    <header className="flex flex-col gap-2 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-1.5">
      {large ? (
        <div className="flex items-center justify-between gap-3">
          <BrandMark size="lg" />
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5">
              <TraitsButton />
              <MyPageButton />
              <PocketButton />
            </div>
            <LangToggle />
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <BrandMark size="md" iconOnly />
          <div className="flex shrink-0 items-center gap-1.5">
            <LangToggle />
            <TraitsButton />
            <MyPageButton />
            <PocketButton />
          </div>
        </div>
      )}
      <XpMeter size={large ? "large" : "compact"} />
    </header>
  );
}
