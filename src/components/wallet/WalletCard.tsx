"use client";

import { forwardRef, type PointerEvent } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { GripVertical, Wifi } from "lucide-react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { useT } from "@/hooks/useT";
import { cardGradient, type CategoryDef } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { themedCategory } from "@/lib/levels";
import { useAppStore } from "@/store/useAppStore";
import { CardEmblem } from "./CardEmblem";
import { FitText } from "@/components/common/FitText";
import { CardPhotoLayer } from "./CardPhotoLayer";

interface WalletCardProps {
  category: CategoryDef;
  /** "full" = Revolut-style credit card, "row" = compact horizontal row. */
  variant?: "full" | "row";
  height?: number;
  /** Hide the lower details (used when cards overlap in a stack). */
  showDetails?: boolean;
  interactive?: boolean;
  showGrip?: boolean;
  /** Straight (square) bottom edge instead of rounded bottom corners; used by the lobby stack. */
  flatBottom?: boolean;
  /** Visible strip of a stacked card; very small strips switch to the tighter one-line row. */
  stripHeight?: number;
  className?: string;
}

/**
 * Revolut-style credit card: gradient, metallic EMV chip, contactless icon,
 * 3D tilt and a light sheen that follows the pointer (or idles on touch screens).
 */
export const WalletCard = forwardRef<HTMLDivElement, WalletCardProps>(function WalletCard(
  { category: baseCategory, variant = "full", height = 184, showDetails = true, interactive = true, showGrip = false, flatBottom = false, stripHeight, className },
  ref,
) {
  const { t } = useT();
  const theme = useAppStore((state) => state.cardTheme);
  const category = themedCategory(baseCategory, theme);
  const { reduced } = useMotionPreference();
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const springX = useSpring(rotateX, { stiffness: 220, damping: 20 });
  const springY = useSpring(rotateY, { stiffness: 220, damping: 20 });

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || !interactive) return;
    const element = event.currentTarget;
    const rect = element.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rotateX.set((0.5 - py) * 10);
    rotateY.set((px - 0.5) * 14);
    element.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    element.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    element.style.setProperty("--sheen", "1");
  };

  const handleLeave = (event: PointerEvent<HTMLDivElement>) => {
    rotateX.set(0);
    rotateY.set(0);
    event.currentTarget.style.setProperty("--sheen", "0");
  };

  // Lobby stack cards are short: smaller emblem, text and padding so six of them fit on screen.
  const compact = height < 150;
  // Very short windows squeeze all six stacked cards in: a slightly smaller emblem keeps the row readable.
  const tight = stripHeight !== undefined && stripHeight < 52;
  // Soft pastel frame in the card's own colour: a clear thin rim, a white inner line and a gentle inner glow.
  const frameStyle = {
    boxShadow: `inset 0 0 0 2.5px color-mix(in srgb, ${category.to} 78%, white), inset 0 0 0 5px rgba(255,255,255,0.5), inset 0 0 18px 2px color-mix(in srgb, ${category.to} 38%, transparent)`,
  };
  const name = t(`categories.${category.id}.name`);
  const tagline = t(`categories.${category.id}.tagline`);

  if (variant === "row") {
    return (
      <div
        ref={ref}
        className={cn("relative overflow-hidden rounded-3xl px-4 text-ink", className)}
        style={{
          background: cardGradient(category),
          height,
          boxShadow: `0 -6px 14px -8px rgba(70,50,50,0.3), 0 4px 0 color-mix(in srgb, ${category.to} 62%, #5f463c), 0 12px 18px -8px ${category.to}, 0 3px 6px rgba(86,70,60,0.12)`,
        }}
      >
        <div className="card-finish" aria-hidden />
        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={frameStyle} />
        <div className="relative flex h-full items-center gap-3">
          <span className="glass rounded-full px-2.5 py-1 text-xs font-extrabold tracking-wider text-ink/80">
            {category.number}
          </span>
          <div className="min-w-0 flex-1">
            <FitText max={15} min={10} className="font-extrabold leading-tight">
              {name}
            </FitText>
            <p className="truncate text-xs text-ink/65">{tagline}</p>
          </div>
          <CardEmblem id={category.id} size={40} />
          {showGrip && <GripVertical size={20} className="text-ink/45" aria-hidden />}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn("relative select-none overflow-hidden text-ink", flatBottom ? "rounded-t-[28px] rounded-b-none" : "rounded-[28px]", className)}
      style={{
        height,
        background: cardGradient(category),
        rotateX: springX,
        rotateY: springY,
        transformPerspective: 900,
        boxShadow: `0 -10px 22px -10px rgba(70,50,50,0.38), 0 6px 0 color-mix(in srgb, ${category.to} 62%, #5f463c), 0 18px 24px -8px ${category.to}, 0 28px 36px -18px rgba(86,70,60,0.35), 0 4px 8px rgba(86,70,60,0.14)`,
      }}
    >
      <CardPhotoLayer cardId={category.id} showCredit={showDetails} />
      <div className="card-finish" aria-hidden />
      {/* Pointer-following light sheen */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          background:
            "radial-gradient(circle at var(--mx, 28%) var(--my, 18%), rgba(255,255,255,0.55), rgba(255,255,255,0) 52%)",
          opacity: "calc(0.25 + var(--sheen, 0) * 0.75)",
        }}
      />
      {/* Idle sweep so touch screens still shimmer */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-sheen-sweep absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/25 to-transparent" />
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={frameStyle} />
      {compact ? (
        // Stack card: emblem, number (above) and the full name. The right edge is kept free for the drag handle only
        // (no wifi mark), and the name shrinks to fit, so a title is never cut when any reasonable size can show it.
        <div className={cn("relative flex h-full flex-col pb-2.5", tight ? "px-2.5 pt-1.5" : "px-3.5 pt-2.5")}>
          <div className="flex items-center gap-2 pr-11">
            <CardEmblem id={category.id} size={tight ? 30 : 38} />
            <div className="min-w-0 flex-1">
              <span
                className={cn(
                  "glass inline-block rounded-full font-extrabold tracking-wider text-ink/80",
                  tight ? "px-1.5 text-[9px] leading-[12px]" : "px-2 py-px text-[10px]",
                )}
              >
                {category.number}
              </span>
              <FitText max={tight ? 14 : 15} min={10} className={cn("leading-tight font-extrabold", tight ? "mt-px" : "mt-0.5")}>
                {name}
              </FitText>
            </div>
          </div>
          {showDetails && <p className="mt-auto max-w-[88%] text-[11px] leading-snug font-medium text-ink/65">{tagline}</p>}
        </div>
      ) : (
        <div className="relative flex h-full flex-col p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CardEmblem id={category.id} />
              <span className="glass rounded-full px-2.5 py-1 text-xs font-extrabold tracking-wider text-ink/80">
                {category.number}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {showGrip && <GripVertical size={18} className="text-ink/45" aria-hidden />}
              <Wifi size={22} className="rotate-90 text-ink/50" aria-hidden />
            </div>
          </div>

          <p className="mt-2.5 pr-10 text-[19px] leading-tight font-extrabold">{name}</p>

          {showDetails && (
            <div className="mt-auto flex items-end justify-between gap-3">
              <p className="max-w-[85%] text-xs leading-snug font-medium text-ink/65">{tagline}</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
});
