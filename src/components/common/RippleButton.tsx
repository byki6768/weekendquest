"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/cn";
import { springs, tapScale } from "@/lib/motion/presets";

interface Ripple {
  id: number;
  x: number;
  y: number;
}

type Variant = "primary" | "soft" | "ghost" | "danger" | "plain";

const VARIANTS: Record<Variant, string> = {
  primary: "gloss bg-linear-to-b from-[#465069] to-[#2b3247] text-white shadow-lift",
  soft: "paper text-ink shadow-soft",
  ghost: "bg-transparent text-ink",
  danger: "gloss bg-linear-to-b from-[#f49aa1] to-[#e46f7a] text-white shadow-lift",
  // No colors: the caller supplies background and text color.
  plain: "",
};

interface RippleButtonProps extends HTMLMotionProps<"button"> {
  variant?: Variant;
  rippleColor?: string;
}

/** Button with tactile Scale Down on press and a Ripple wave from the touch point. */
export function RippleButton({
  children,
  className,
  variant = "primary",
  rippleColor,
  onPointerDown,
  type = "button",
  ...rest
}: RippleButtonProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const counter = useRef(0);

  return (
    <motion.button
      type={type}
      whileTap={{ scale: tapScale }}
      whileHover={{ y: -1 }}
      transition={springs.snappy}
      className={cn(
        "relative inline-flex min-h-11 items-center justify-center gap-2 overflow-hidden rounded-2xl px-5 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50",
        VARIANTS[variant],
        className,
      )}
      onPointerDown={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        counter.current += 1;
        const ripple = { id: counter.current, x: event.clientX - rect.left, y: event.clientY - rect.top };
        setRipples((current) => [...current.slice(-3), ripple]);
        onPointerDown?.(event);
      }}
      {...rest}
    >
      {children as ReactNode}
      {ripples.map((ripple) => (
        <motion.span
          key={ripple.id}
          aria-hidden
          className="pointer-events-none absolute rounded-full"
          style={{
            left: ripple.x - 70,
            top: ripple.y - 70,
            width: 140,
            height: 140,
            background: rippleColor ?? "rgba(255,255,255,0.45)",
          }}
          initial={{ scale: 0, opacity: 0.7 }}
          animate={{ scale: 2.4, opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          onAnimationComplete={() => setRipples((current) => current.filter((item) => item.id !== ripple.id))}
        />
      ))}
    </motion.button>
  );
}
