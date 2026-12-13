"use client";

import { motion } from "framer-motion";
import { springs } from "@/lib/motion/presets";

export type EnergyTier = "low" | "mid" | "high" | "max";

export function energyTier(energy: number): EnergyTier {
  if (energy <= 30) return "low";
  if (energy <= 60) return "mid";
  if (energy <= 85) return "high";
  return "max";
}

export const TIER_STYLE: Record<EnergyTier, { liquid: string; ambient: string }> = {
  low: { liquid: "#BDB1F7", ambient: "#F4F1FC" },
  mid: { liquid: "#8EDCCD", ambient: "#EAF8F4" },
  high: { liquid: "#FFD98A", ambient: "#FFF4E3" },
  max: { liquid: "#F7B18B", ambient: "#FFEBE3" },
};

/** Mouth curve morphs smoothly from a frown (low) to a wide smile (high). */
function mouthPath(energy: number): string {
  const s = (energy - 55) / 45; // about -1 .. +1
  const control = 62 + Math.max(-1, Math.min(1, s)) * 22;
  return `M30 62 Q50 ${control.toFixed(1)} 70 62`;
}

/** Morphing SVG mood face driven by the energy value (SVG Morphing via motion.path). */
export function MoodFace({ energy, size = 96 }: { energy: number; size?: number }) {
  const sleepy = energy <= 30;
  const eyeRy = sleepy ? 2.4 : energy >= 86 ? 8 : 6;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="50" r="44" fill="rgba(255,255,255,0.9)" />
      <motion.g animate={{ opacity: energy >= 61 ? 1 : 0 }}>
        <circle cx="25" cy="62" r="6" fill="#FFB4A8" opacity="0.7" />
        <circle cx="75" cy="62" r="6" fill="#FFB4A8" opacity="0.7" />
      </motion.g>
      {[34, 66].map((cx) => (
        <motion.ellipse
          key={cx}
          cx={cx}
          cy="42"
          rx="5.5"
          animate={{ ry: eyeRy }}
          transition={springs.soft}
          fill="#353D52"
          className="animate-blink"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
      ))}
      <motion.path
        fill="none"
        stroke="#353D52"
        strokeWidth="5"
        strokeLinecap="round"
        initial={false}
        animate={{ d: mouthPath(energy) }}
        transition={springs.soft}
      />
      <motion.text
        x="76"
        y="22"
        fontSize="14"
        fontWeight="800"
        fill="#A898EF"
        animate={{ opacity: sleepy ? [0.2, 1, 0.2] : 0, y: sleepy ? [24, 16, 24] : 22 }}
        transition={{ duration: 2.2, repeat: Infinity }}
      >
        z
      </motion.text>
    </svg>
  );
}

const WAVE_PATH = "M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0 Z";

/** Circular battery gauge with an animated liquid wave rising inside it. */
export function EnergyDial({ energy, size = 220 }: { energy: number; size?: number }) {
  const tier = energyTier(energy);
  const color = TIER_STYLE[tier].liquid;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} data-testid="energy-dial" data-tier={tier}>
      <div className="absolute inset-0 overflow-hidden rounded-full paper shadow-soft ring-8 ring-white">
        <motion.div
          className="absolute inset-x-0 bottom-0"
          animate={{ height: `${energy}%`, backgroundColor: color }}
          transition={springs.soft}
        >
          <div className="absolute inset-x-0 -top-3 h-4 overflow-hidden">
            <svg className="animate-liquid-wave-slow absolute top-0 left-0 h-4 w-[200%] opacity-60" viewBox="0 0 200 20" preserveAspectRatio="none">
              <motion.path d={WAVE_PATH} animate={{ fill: color }} />
            </svg>
          </div>
          <div className="absolute inset-x-0 -top-2 h-3 overflow-hidden">
            <svg className="animate-liquid-wave absolute top-0 left-0 h-3 w-[200%]" viewBox="0 0 200 20" preserveAspectRatio="none">
              <motion.path d={WAVE_PATH} animate={{ fill: color }} />
            </svg>
          </div>
        </motion.div>
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <MoodFace energy={energy} size={size * 0.44} />
        <span
          className="rounded-full bg-white/90 px-2.5 py-0.5 text-sm font-extrabold tabular-nums shadow-soft"
          data-testid="energy-value"
        >
          {energy}%
        </span>
      </div>
    </div>
  );
}
