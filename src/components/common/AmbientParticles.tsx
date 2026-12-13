"use client";

import { useMemo } from "react";
import { useAppStore } from "@/store/useAppStore";

function seeded(index: number, salt: number) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Optional ambient backdrop: sparkle, snow or rain. Off by default; enable it in the Animation Lab. */
export function AmbientParticles() {
  const mode = useAppStore((state) => state.ambient);
  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, index) => ({
        left: seeded(index, 1) * 100,
        top: seeded(index, 2) * 100,
        delay: seeded(index, 3) * -10,
        duration: 6 + seeded(index, 4) * 8,
        size: 4 + seeded(index, 5) * 8,
        drift: (seeded(index, 6) - 0.5) * 60,
      })),
    [],
  );

  if (mode === "off") return null;
  return (
    <div aria-hidden data-testid="ambient" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
      {particles.map((p, index) => {
        if (mode === "sparkle") {
          return (
            <span
              key={index}
              className="animate-pulse-soft absolute rounded-full bg-amber-300/80"
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: p.size,
                height: p.size,
                animationDelay: `${p.delay}s`,
                boxShadow: "0 0 12px 3px rgba(255,200,80,0.6)",
              }}
            />
          );
        }
        const isRain = mode === "rain";
        return (
          <span
            key={index}
            className="animate-fall absolute -top-4 block"
            style={{
              left: `${p.left}%`,
              width: isRain ? 2 : p.size,
              height: isRain ? 18 + p.size * 2 : p.size,
              borderRadius: 9999,
              background: isRain ? "rgba(59,158,255,0.55)" : "rgba(255,255,255,0.95)",
              boxShadow: isRain ? undefined : "0 0 6px rgba(148,163,184,0.6)",
              animationDuration: `${isRain ? 1.2 + p.duration / 10 : p.duration}s`,
              animationDelay: `${p.delay}s`,
              ["--drift" as string]: `${isRain ? 6 : p.drift}px`,
            }}
          />
        );
      })}
    </div>
  );
}
