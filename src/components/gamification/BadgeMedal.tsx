"use client";

import { Compass, Dices, Fingerprint, ListOrdered, Lock, Ticket, type LucideIcon } from "lucide-react";
import { BADGE_BY_ID } from "@/lib/badges";
import { cn } from "@/lib/cn";
import type { BadgeId } from "@/lib/types";

const ICONS: Record<BadgeId, LucideIcon> = {
  neatFreak: ListOrdered,
  curiousExplorer: Compass,
  fateSeeker: Dices,
  weekendPioneer: Ticket,
  selfDiscoverer: Fingerprint,
};

interface BadgeMedalProps {
  id: BadgeId;
  size?: number;
  locked?: boolean;
  className?: string;
}

export function BadgeMedal({ id, size = 64, locked = false, className }: BadgeMedalProps) {
  const badge = BADGE_BY_ID[id];
  const Icon = locked ? Lock : ICONS[id];
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full text-white",
        locked && "grayscale",
        className,
      )}
      style={{
        width: size,
        height: size,
        background: locked ? "#CBD5E1" : `linear-gradient(135deg, ${badge.from}, ${badge.to})`,
        boxShadow: locked
          ? "inset 0 0 0 4px rgba(255,255,255,0.5)"
          : `0 8px 20px ${badge.to}55, inset 0 0 0 4px rgba(255,255,255,0.45)`,
      }}
    >
      <Icon size={size * 0.46} strokeWidth={2.3} />
    </span>
  );
}
