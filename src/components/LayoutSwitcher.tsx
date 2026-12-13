"use client";

import { useEffect } from "react";
import { AppShell as DesktopShell } from "@/layouts/desktop/AppShell";
import { AppShell as LandscapeShell } from "@/layouts/mobile_landscape/AppShell";
import { AppShell as PortraitShell } from "@/layouts/mobile_portrait/AppShell";
import type { ResolvedLayout } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";

/** Maps the viewport to one of the three layouts (presentation only; logic is shared). */
export function detectLayout(width: number, height: number): ResolvedLayout {
  if (width >= 1024 || (width >= 800 && height >= 600)) return "desktop";
  if (width > height && height < 600) return "mobile_landscape";
  return "mobile_portrait";
}

/**
 * Renders the layout chosen by the user ("auto" follows the viewport).
 * SSR and the first client render use mobile_portrait; the real layout is resolved after mount.
 */
export function LayoutSwitcher() {
  const layoutMode = useAppStore((state) => state.layoutMode);
  const resolved = useAppStore((state) => state.resolvedLayout);
  const setResolved = useAppStore((state) => state.setResolvedLayout);

  useEffect(() => {
    if (layoutMode !== "auto") {
      setResolved(layoutMode);
      return;
    }
    const update = () => setResolved(detectLayout(window.innerWidth, window.innerHeight));
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [layoutMode, setResolved]);

  if (resolved === "desktop") return <DesktopShell />;
  if (resolved === "mobile_landscape") return <LandscapeShell />;
  return <PortraitShell />;
}
