"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";
import { listItemVariants } from "@/lib/motion/presets";
import { MOTION_PREFS } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { ScreenHeader } from "@/components/quest/ScreenHeader";
import { DEMOS, DEMO_GROUPS, type DemoId } from "./demos";

function DemoCard({ id }: { id: DemoId }) {
  const { t } = useT();
  const [run, setRun] = useState(0);
  const Demo = DEMOS[id];
  const label = t(`lab.items.${id}`);
  const [name, ...rest] = label.split(" — ");
  return (
    <article className="surface flex flex-col gap-3 p-3.5" data-testid={`lab-item-${id}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-extrabold">{name}</h3>
          {rest.length > 0 && <p className="mt-0.5 text-xs text-muted">{rest.join(" — ")}</p>}
        </div>
        <button
          type="button"
          aria-label={`${t("lab.replay")}: ${name}`}
          data-testid={`lab-replay-${id}`}
          onClick={() => setRun((value) => value + 1)}
          className="flex size-9 shrink-0 items-center justify-center rounded-full well text-muted"
        >
          <RotateCcw size={15} aria-hidden />
        </button>
      </div>
      <Demo key={run} />
    </article>
  );
}

/** Animation Lab: every signature and core motion, replayable, plus motion / ambient preferences. */
export function LabScreen() {
  const { t } = useT();
  const layout = useAppStore((state) => state.resolvedLayout);
  const navigate = useAppStore((state) => state.navigate);
  const motionPref = useAppStore((state) => state.motionPref);
  const setMotionPref = useAppStore((state) => state.setMotionPref);

  const columns = layout === "mobile_landscape" ? "grid-cols-2" : "grid-cols-1";

  return (
    <div className="h-full overflow-y-auto overscroll-contain" data-testid="lab-scroll">
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pt-3 pb-24">
        <ScreenHeader title={t("lab.title")} subtitle={t("lab.subtitle")} onBack={() => navigate("lobby")} />

        <section className="surface flex flex-wrap items-center gap-3 p-3.5" aria-label={t("lab.motion")}>
          <h2 className="text-sm font-extrabold">{t("lab.motion")}</h2>
          <div role="group" className="flex rounded-full well p-1">
            {MOTION_PREFS.map((pref) => (
              <button
                key={pref}
                type="button"
                data-testid={`motion-${pref}`}
                aria-pressed={motionPref === pref}
                onClick={() => setMotionPref(pref)}
                className={cn(
                  "min-h-9 rounded-full px-3.5 text-xs font-extrabold transition-colors",
                  motionPref === pref ? "bg-ink text-white" : "text-muted",
                )}
              >
                {t(`lab.motionOptions.${pref}`)}
              </button>
            ))}
          </div>
        </section>

        {DEMO_GROUPS.map((group, groupIndex) => (
          <motion.section
            key={group.id}
            custom={groupIndex}
            variants={listItemVariants}
            initial="hidden"
            animate="show"
            aria-label={t(`lab.groups.${group.id}`)}
          >
            <h2 className="mb-2 text-xs font-extrabold tracking-[0.18em] text-muted uppercase">{t(`lab.groups.${group.id}`)}</h2>
            <div className={cn("grid gap-3", columns)}>
              {group.items.map((id) => (
                <DemoCard key={id} id={id} />
              ))}
            </div>
          </motion.section>
        ))}
      </div>
    </div>
  );
}
