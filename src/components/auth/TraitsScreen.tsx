"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Footprints,
  Gem,
  House,
  PiggyBank,
  Sparkles,
  Train,
  TreePine,
  User,
  Users,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { FlipCard } from "@/components/quest/FlipCard";
import { ScreenHeader } from "@/components/quest/ScreenHeader";
import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID, cardGradient } from "@/lib/categories";
import { ratedCount, topFitCategories } from "@/lib/fitStats";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import { TASTE_GROUPS, sameTastes, sanitizeTastes, type Tastes } from "@/lib/tastes";
import type { MbtiAxis, TasteGroupId } from "@/lib/types";
import { TRAITS_XP } from "@/lib/xp";
import { useAppStore } from "@/store/useAppStore";

const AXES: Array<{ axis: MbtiAxis; letters: [string, string] }> = [
  { axis: "ei", letters: ["E", "I"] },
  { axis: "ns", letters: ["N", "S"] },
  { axis: "ft", letters: ["F", "T"] },
  { axis: "pj", letters: ["P", "J"] },
];

const TASTE_ICONS: Record<string, LucideIcon> = {
  indoor: House,
  outdoor: TreePine,
  thrifty: PiggyBank,
  balanced: Wallet,
  treat: Gem,
  nearby: Footprints,
  daytrip: Train,
  solo: User,
  friends: Users,
  family: UsersRound,
};

const DEFAULT_MBTI = "ENFP";
const EMPTY_TASTES: Tastes = {};

/**
 * My Traits: the personal taste profile. MBTI flip cards, taste chips and a "best-fit categories" ranking built
 * from the quests the player rated after stamping. Works for every account type, because members who signed in
 * with Google / email / mobile number never went through the guest MBTI step.
 */
export function TraitsScreen() {
  const { t } = useT();
  const layout = useAppStore((state) => state.resolvedLayout);
  const session = useAppStore((state) => state.session);
  const profile = useAppStore((state) => state.profile);
  const stamps = useAppStore((state) => state.stamps);
  const navigate = useAppStore((state) => state.navigate);
  const saveProfile = useAppStore((state) => state.saveProfile);
  const pushToast = useAppStore((state) => state.pushToast);

  const savedMbti = profile?.mbti ?? null;
  const savedTastes = profile?.tastes ?? EMPTY_TASTES;
  const [mbti, setMbti] = useState(savedMbti ?? DEFAULT_MBTI);
  const [tastes, setTastes] = useState<Tastes>(() => sanitizeTastes(savedTastes));
  const firstClaimed = useAppStore((state) => state.xpClaims.includes("traits:first"));
  // Saving stays available until the first-time bonus has been collected, even if nothing was changed.
  const changed =
    !firstClaimed || savedMbti === null || mbti !== savedMbti || !sameTastes(tastes, sanitizeTastes(savedTastes));

  const fitRows = useMemo(() => topFitCategories(stamps, 3), [stamps]);
  const rated = useMemo(() => ratedCount(stamps), [stamps]);

  if (!session) return null;

  const setLetter = (index: number, letter: string) =>
    setMbti((current) => current.slice(0, index) + letter + current.slice(index + 1));
  const toggleTaste = (group: TasteGroupId, option: string) =>
    setTastes((current) => {
      const next = { ...current };
      if (next[group] === option) delete next[group];
      else next[group] = option;
      return next;
    });

  const save = () => {
    const store = useAppStore.getState();
    saveProfile({ nickname: profile?.nickname ?? session.label, mbti, tastes });
    // First time here: a one-off XP bonus and the Self Discoverer badge.
    if (store.claimXp("traits:first", TRAITS_XP, true)) {
      pushToast("toast.traitsSavedXp", { xp: TRAITS_XP }, "success");
      store.unlockBadge("selfDiscoverer");
    } else {
      pushToast("toast.traitsSaved", undefined, "success");
    }
  };

  const cols = layout === "mobile_landscape" ? "grid-cols-4" : "grid-cols-2";
  const cardHeight = layout === "mobile_landscape" ? 128 : 150;
  const maxMatch = Math.max(1, ...fitRows.map((row) => row.match));

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto px-4 pt-3 pb-8" data-testid="traits">
      <ScreenHeader title={t("traits.title")} subtitle={t("traits.subtitle")} onBack={() => navigate("lobby")} />

      <section className="surface p-4" aria-label={t("traits.mbtiTitle")}>
        <div className="mb-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold">{t("traits.mbtiTitle")}</h2>
            <p className="text-xs text-muted">{t("auth.mbtiHint")}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[11px] font-bold text-muted">{t(savedMbti ? "traits.saved" : "traits.notSet")}</p>
            <div className="flex justify-end gap-0.5 text-2xl font-black tracking-wider" data-testid="traits-result">
              {mbti.split("").map((letter, index) => (
                <AnimatePresence key={index} mode="popLayout" initial={false}>
                  <motion.span
                    key={letter}
                    initial={{ y: -14, opacity: 0, scale: 0.6 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: 14, opacity: 0 }}
                    transition={springs.bouncy}
                  >
                    {letter}
                  </motion.span>
                </AnimatePresence>
              ))}
            </div>
          </div>
        </div>
        <div className={`grid gap-3 ${cols}`}>
          {AXES.map(({ axis, letters }, index) => (
            <FlipCard
              key={axis}
              axis={axis}
              letters={letters}
              value={mbti[index]}
              onChange={(letter) => setLetter(index, letter)}
              height={cardHeight}
            />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t("traits.summary")} data-testid="traits-summary">
          {mbti.split("").map((letter, index) => (
            <li key={index} className="rounded-full bg-lavender px-2.5 py-1 text-[11px] font-bold text-violet">
              {letter} · {t(`mbti.${letter}`)}
            </li>
          ))}
        </ul>
      </section>

      <section className="surface p-4" aria-label={t("traits.tastesTitle")} data-testid="traits-tastes">
        <h2 className="text-sm font-extrabold">{t("traits.tastesTitle")}</h2>
        <p className="mb-3 text-xs text-muted">{t("traits.tastesHint")}</p>
        <div className="flex flex-col gap-3">
          {TASTE_GROUPS.map((group) => (
            <div key={group.id} role="group" aria-label={t(`traits.groups.${group.id}`)}>
              <p className="mb-1.5 text-[11px] font-extrabold tracking-wide text-muted uppercase">{t(`traits.groups.${group.id}`)}</p>
              <div className="flex flex-wrap gap-2">
                {group.options.map((option) => {
                  const Icon = TASTE_ICONS[option];
                  const active = tastes[group.id] === option;
                  return (
                    <motion.button
                      key={option}
                      type="button"
                      data-testid={`taste-${option}`}
                      aria-pressed={active}
                      onClick={() => toggleTaste(group.id, option)}
                      whileTap={{ scale: 0.94 }}
                      transition={springs.snappy}
                      className={cn(
                        "flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition-colors",
                        active ? "bg-ink text-white shadow-soft" : "paper text-ink",
                      )}
                    >
                      <Icon size={16} aria-hidden />
                      {t(`traits.options.${option}`)}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="surface p-4" aria-label={t("traits.fitTitle")} data-testid="traits-fit">
        <h2 className="text-sm font-extrabold">{t("traits.fitTitle")}</h2>
        {fitRows.length === 0 ? (
          <p className="mt-1 text-xs text-muted" data-testid="traits-fit-empty">
            {t("traits.fitEmpty")}
          </p>
        ) : (
          <>
            <p className="mb-3 text-xs text-muted">{t("traits.fitHint", { count: rated })}</p>
            <ol className="flex flex-col gap-2.5" data-testid="traits-fit-list">
              {fitRows.map((row, index) => (
                <li key={row.category} className="flex items-center gap-3" data-testid="traits-fit-row">
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-black text-ink shadow-soft"
                    style={{ background: cardGradient(CATEGORY_BY_ID[row.category]) }}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="min-w-0 flex-1 text-sm font-extrabold">{t(`categories.${row.category}.name`)}</p>
                      <p className="shrink-0 text-xs font-bold text-muted tabular-nums">{t("traits.fitCount", { count: row.match })}</p>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                      <motion.div
                        className="h-full rounded-full bg-linear-to-r from-mint to-violet"
                        initial={{ width: 0 }}
                        animate={{ width: `${(row.match / maxMatch) * 100}%` }}
                        transition={springs.soft}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <p className="flex items-start gap-2 rounded-2xl bg-sun/80 px-4 py-3 text-xs text-muted">
        <Sparkles size={15} className="mt-px shrink-0" aria-hidden />
        {t("traits.usedFor", { xp: TRAITS_XP })}
      </p>

      <RippleButton data-testid="traits-save" disabled={!changed} onClick={save} className="h-14 w-full text-base">
        <Check size={20} aria-hidden />
        {t("traits.save")}
      </RippleButton>
    </div>
  );
}
