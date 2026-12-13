"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useAnimate } from "framer-motion";
import { useAppStore, type HeroState } from "@/store/useAppStore";

/** The app stage may have rounded corners on desktop (phone-style frame); the clone must end with the same radius. */
function stageRadius() {
  const stage = document.getElementById("app-stage");
  return stage ? parseFloat(getComputedStyle(stage).borderTopLeftRadius) || 0 : 0;
}

function HeroClone({ hero }: { hero: HeroState }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const setHero = useAppStore((state) => state.setHero);

  useEffect(() => {
    let cancelled = false;
    let covered = false;
    const cover = () => {
      if (covered) return;
      covered = true;
      hero.onCovered();
    };
    // Safety net: never leave the user stuck behind the overlay.
    const failSafe = window.setTimeout(() => {
      cover();
      setHero(null);
    }, 2500);

    const run = async () => {
      await animate(
        scope.current,
        {
          top: hero.to.top,
          left: hero.to.left,
          width: hero.to.width,
          height: hero.to.height,
          borderRadius: stageRadius(),
        },
        { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
      );
      if (cancelled) return;
      cover();
      await new Promise((resolve) => window.setTimeout(resolve, 140));
      if (cancelled) return;
      await animate(scope.current, { opacity: 0 }, { duration: 0.32 });
      if (!cancelled) setHero(null);
    };
    void run();

    return () => {
      cancelled = true;
      window.clearTimeout(failSafe);
    };
    // The hero object is stable for the lifetime of this clone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      ref={scope}
      aria-hidden
      data-testid="hero-clone"
      className="fixed z-[90] overflow-hidden"
      style={{
        top: hero.from.top,
        left: hero.from.left,
        width: hero.from.width,
        height: hero.from.height,
        borderRadius: hero.radius,
        background: hero.background,
        boxShadow: "0 24px 60px rgba(86,70,60,0.25)",
      }}
    />
  );
}

/** Hero / Shared Element transition layer (see useHeroLaunch). */
export function HeroLayer() {
  const hero = useAppStore((state) => state.hero);
  return <AnimatePresence>{hero && <HeroClone key="hero" hero={hero} />}</AnimatePresence>;
}
