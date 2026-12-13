"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  className?: string;
}

export function ScreenHeader({ title, subtitle, onBack, backLabel, className }: ScreenHeaderProps) {
  const { t } = useT();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      {onBack && (
        <motion.button
          type="button"
          onClick={onBack}
          whileTap={{ scale: 0.88, x: -3 }}
          aria-label={backLabel ?? t("common.back")}
          data-testid="back-button"
          className="flex size-11 shrink-0 items-center justify-center rounded-full paper shadow-soft"
        >
          <ArrowLeft size={20} aria-hidden />
        </motion.button>
      )}
      <div className="min-w-0 pt-0.5">
        <h1 className="text-[22px] leading-tight font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}
