"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { AccountSync } from "@/components/common/AccountSync";
import { HeroLayer } from "@/components/common/HeroLayer";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { LayoutSwitcher } from "./LayoutSwitcher";
import { useAppStore } from "@/store/useAppStore";
import { LogoMark } from "@/components/common/BrandLogo";

function Splash() {
  return (
    <div className="flex h-dvh w-full items-center justify-center bg-canvas" data-testid="splash" role="status" aria-label="Loading">
      <div className="animate-pulse-soft">
        <LogoMark size={96} />
      </div>
    </div>
  );
}

/** Root client component: hydrates persisted state, applies language / motion attributes, mounts the layout. */
export function AppRoot() {
  const hydrated = useAppStore((state) => state.hydrated);
  const lang = useAppStore((state) => state.lang);
  const { reduced } = useMotionPreference();

  useEffect(() => {
    let cancelled = false;
    const finish = () => {
      if (cancelled) return;
      useAppStore.getState().setHydrated();
    };
    const result = useAppStore.persist.rehydrate();
    if (result && typeof (result as Promise<void>).then === "function") {
      (result as Promise<void>).then(finish, finish);
    } else {
      finish();
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? "reduced" : "full";
  }, [reduced]);

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      {hydrated ? <LayoutSwitcher /> : <Splash />}
      <HeroLayer />
      <AccountSync />
    </MotionConfig>
  );
}
