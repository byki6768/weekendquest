"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { GripVertical } from "lucide-react";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";

interface DragHandleProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** "pill" draws its own grip bubble; "bare" is an invisible hit area over a grip drawn by the card. */
  look?: "pill" | "bare";
}

/**
 * Dedicated drag grip. Dragging only starts here so the rest of the card keeps native scrolling
 * and taps (touch-action: none applies to the handle only).
 */
export const DragHandle = forwardRef<HTMLButtonElement, DragHandleProps>(function DragHandle(
  { look = "pill", className, onClick, style, ...rest },
  ref,
) {
  const { t } = useT();
  return (
    <button
      ref={ref}
      type="button"
      aria-label={t("lobby.dragHandle")}
      {...rest}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.(event);
      }}
      onKeyDown={(event) => {
        // Keep Enter / Space on the grip from activating the card underneath.
        event.stopPropagation();
        rest.onKeyDown?.(event);
      }}
      style={{ touchAction: "none", ...style }}
      className={cn(
        "flex cursor-grab items-center justify-center text-ink/60 active:cursor-grabbing",
        look === "pill" ? "size-10 rounded-full bg-white/45 backdrop-blur-sm" : "h-full w-12",
        className,
      )}
    >
      {look === "pill" && <GripVertical size={18} aria-hidden />}
    </button>
  );
});
