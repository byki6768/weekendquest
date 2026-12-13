"use client";

import { motion, type TargetAndTransition } from "framer-motion";
import { Car, Clapperboard, Coffee, Palette, Plane, Sparkles, Users, type LucideIcon } from "lucide-react";
import type { CategoryId } from "@/lib/types";

const ICONS: Record<CategoryId, LucideIcon> = {
  aiChoice: Sparkles,
  hobby: Palette,
  friends: Users,
  movie: Clapperboard,
  domestic: Car,
  overseas: Plane,
  cafe: Coffee,
};

// Every category icon has its own looping motion so the wallet feels alive.
const MOTIONS: Record<CategoryId, TargetAndTransition> = {
  aiChoice: { rotate: [0, 18, -12, 0], scale: [1, 1.15, 1] },
  hobby: { rotate: [-10, 10, -10] },
  friends: { y: [0, -5, 0] },
  movie: { rotate: [0, -12, 0], y: [0, -2, 0] },
  domestic: { x: [-4, 5, -4] },
  overseas: { x: [-3, 4, -3], y: [3, -4, 3] },
  cafe: { y: [0, -4, 0], rotate: [0, 4, 0] },
};

interface CategoryIconProps {
  id: CategoryId;
  size?: number;
  className?: string;
  animated?: boolean;
}

export function CategoryIcon({ id, size = 28, className, animated = true }: CategoryIconProps) {
  const Icon = ICONS[id];
  return (
    <motion.span
      aria-hidden
      className={className}
      style={{ display: "inline-flex" }}
      animate={animated ? MOTIONS[id] : undefined}
      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
    >
      <Icon size={size} strokeWidth={2.2} />
    </motion.span>
  );
}
