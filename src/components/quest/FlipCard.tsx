"use client";

import { motion } from "framer-motion";
import { Repeat2 } from "lucide-react";
import { useT } from "@/hooks/useT";
import { springs } from "@/lib/motion/presets";
import type { MbtiAxis } from "@/lib/types";

const AXIS_COLORS: Record<MbtiAxis, { front: [string, string]; back: [string, string] }> = {
  ei: { front: ["#FFD0B0", "#FFAFA8"], back: ["#C6E1FC", "#9EC6F0"] },
  ns: { front: ["#DCD2FC", "#B9BEF6"], back: ["#C4F0E6", "#93DACF"] },
  ft: { front: ["#FFC9DC", "#FFD6C2"], back: ["#D9DEE8", "#B9C2D3"] },
  pj: { front: ["#FFE9A8", "#FFCB8A"], back: ["#EDD4BC", "#D2AE95"] },
};

interface FlipCardProps {
  axis: MbtiAxis;
  /** The two letters of the axis, e.g. ["E", "I"]. The front shows the first one. */
  letters: [string, string];
  value: string;
  onChange: (letter: string) => void;
  height?: number;
}

function Face({
  letter,
  axis,
  colors,
  back,
}: {
  letter: string;
  axis: MbtiAxis;
  colors: [string, string];
  back?: boolean;
}) {
  const { t } = useT();
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-3xl text-ink"
      style={{
        background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`,
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: back ? "rotateY(180deg)" : undefined,
        boxShadow: "0 12px 24px -8px rgba(86,70,60,0.22), inset 0 1px 0 rgba(255,255,255,0.8), inset 0 0 0 1px rgba(255,255,255,0.3)",
      }}
    >
      <span className="text-[10px] font-extrabold tracking-widest uppercase opacity-85">
        {t(`mbti.axis.${axis}`)}
      </span>
      <span className="text-5xl leading-none font-black">{letter}</span>
      <span className="text-xs font-bold">{t(`mbti.${letter}`)}</span>
      <Repeat2 size={16} className="mt-1 opacity-80" aria-hidden />
    </div>
  );
}

/** 3D flip card (preserve-3d, rotateY 180deg) used to pick one letter of the MBTI. */
export function FlipCard({ axis, letters, value, onChange, height = 150 }: FlipCardProps) {
  const flipped = value === letters[1];
  const colors = AXIS_COLORS[axis];
  return (
    <motion.button
      type="button"
      data-testid={`mbti-${axis}`}
      data-value={value}
      aria-pressed={flipped}
      aria-label={`${letters[0]} / ${letters[1]}: ${value}`}
      onClick={() => onChange(flipped ? letters[0] : letters[1])}
      whileTap={{ scale: 0.95 }}
      className="relative w-full"
      style={{ height, perspective: 900 }}
    >
      <motion.div
        className="absolute inset-0"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={springs.soft}
      >
        <Face letter={letters[0]} axis={axis} colors={colors.front} />
        <Face letter={letters[1]} axis={axis} colors={colors.back} back />
      </motion.div>
    </motion.button>
  );
}
