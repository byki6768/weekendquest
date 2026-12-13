import type { Transition, Variants } from "framer-motion";

/** Shared motion presets. Keep every spring and duration in one place (Design Protocol section 4). */
export const durations = {
  micro: 0.18,
  base: 0.32,
  reward: 0.9,
} as const;

export const springs = {
  /** Cards and modals: stiffness 300-360, damping 24-28. */
  soft: { type: "spring", stiffness: 300, damping: 26 } satisfies Transition,
  snappy: { type: "spring", stiffness: 360, damping: 24 } satisfies Transition,
  /** Gacha winner reveal. */
  bouncy: { type: "spring", stiffness: 420, damping: 22 } satisfies Transition,
  /** Rubber stamp: heavy landing. */
  stamp: { type: "spring", stiffness: 300, damping: 16 } satisfies Transition,
  gentle: { type: "spring", stiffness: 180, damping: 22 } satisfies Transition,
};

export const tapScale = 0.96;

export const microTransition: Transition = { duration: durations.micro, ease: "easeOut" };

/** Direction-aware screen transition used by the single-page state machine. */
export const screenVariants: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 56, scale: 0.985 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -56, scale: 0.985 }),
};

export const screenTransition: Transition = { ...springs.soft, opacity: { duration: 0.22 } };

export const listItemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: { ...springs.soft, delay: index * 0.06 },
  }),
};

export const shakeKeyframes = [0, -12, 12, -9, 9, -5, 5, 0];
