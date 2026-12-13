"use client";

import { motion } from "framer-motion";
import { Check, Search, Sparkles } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import type { Timeframe } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { WalletCard } from "@/components/wallet/WalletCard";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { EnergyDial, TIER_STYLE, energyTier } from "./EnergyDial";
import { ScreenHeader } from "./ScreenHeader";

const CHIPS: Timeframe[] = ["ai", "fri", "sat", "sun", "weekend", "fri_sun"];

/** S03 - Energy Battery Dial (liquid wave + morphing face) and the 6 timeframe chips. */
export function TimeframeScreen() {
  const { t } = useT();
  const layout = useAppStore((state) => state.resolvedLayout);
  const energy = useAppStore((state) => state.energy);
  const setEnergy = useAppStore((state) => state.setEnergy);
  const timeframe = useAppStore((state) => state.timeframe);
  const setTimeframe = useAppStore((state) => state.setTimeframe);
  const category = useAppStore((state) => state.selectedCategory);
  const navigate = useAppStore((state) => state.navigate);

  const tier = energyTier(energy);
  const wide = layout === "mobile_landscape";
  const dialSize = wide ? 170 : 216;

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col gap-3 overflow-y-auto px-4 pt-3 pb-6">
      <ScreenHeader
        title={t("timeframe.title")}
        subtitle={t("timeframe.subtitle")}
        onBack={() => navigate("lobby")}
      />

      {category && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springs.soft}
          data-testid="selected-category"
        >
          <WalletCard category={CATEGORY_BY_ID[category]} variant="row" height={60} interactive={false} />
        </motion.div>
      )}

      <div className={cn("grid gap-4", wide && "grid-cols-2")}>
        <motion.section
          className="surface flex flex-col gap-4 p-4"
          animate={{ backgroundColor: TIER_STYLE[tier].ambient }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <h2 className="text-sm font-extrabold">{t("timeframe.energyTitle")}</h2>
            <p className="text-xs text-muted">{t("timeframe.energyHint")}</p>
          </div>
          <EnergyDial energy={energy} size={dialSize} />
          <p className="text-center text-base font-extrabold" data-testid="energy-tier" aria-live="polite">
            {t(`timeframe.tiers.${tier}`)}
          </p>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={energy}
            data-testid="energy-slider"
            aria-label={t("timeframe.energyLabel")}
            aria-valuetext={`${energy}%`}
            className="energy-range"
            onChange={(event) => setEnergy(Number(event.target.value))}
          />
          <div className="flex justify-between text-[11px] font-bold text-muted">
            <span>10%</span>
            <span>100%</span>
          </div>
        </motion.section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-extrabold">{t("timeframe.chipsTitle")}</h2>
          <div className="grid grid-cols-2 gap-3">
            {CHIPS.map((chip) => {
              const selected = chip === timeframe;
              const isAi = chip === "ai";
              return (
                <div key={chip} className="relative">
                  {isAi && !selected && (
                    <span
                      aria-hidden
                      className="animate-halo pointer-events-none absolute inset-0 rounded-2xl bg-sunset/50"
                    />
                  )}
                  <RippleButton
                    variant="plain"
                    data-testid={`chip-${chip}`}
                    aria-pressed={selected}
                    onClick={() => setTimeframe(chip)}
                    rippleColor={selected ? "rgba(255,255,255,0.4)" : "rgba(139,109,246,0.25)"}
                    className={cn(
                      "w-full justify-start px-4 text-[15px]",
                      isAi && !selected && "animate-breathing",
                      selected ? "bg-ink text-white shadow-lift" : "paper text-ink shadow-soft",
                      chip === "fri_sun" && "col-span-2",
                    )}
                  >
                    {isAi ? <Sparkles size={18} aria-hidden className={selected ? "text-sun" : "text-sunset"} /> : null}
                    <span className="flex-1 text-left">{t(`timeframe.chips.${chip}`)}</span>
                    {selected && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={springs.bouncy} className="flex">
                        <Check size={18} aria-hidden />
                      </motion.span>
                    )}
                  </RippleButton>
                </div>
              );
            })}
          </div>

          <RippleButton
            data-testid="find-quest"
            className="mt-2 h-14 w-full text-base"
            onClick={() => navigate("aiLoading")}
          >
            <Search size={18} aria-hidden />
            {t("timeframe.find")}
          </RippleButton>
        </section>
      </div>
    </div>
  );
}
