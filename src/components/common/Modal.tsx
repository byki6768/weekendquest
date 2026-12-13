"use client";

import { useEffect, useId, type ReactNode } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";

interface ModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  testId?: string;
}

/** Bottom-sheet style modal with a spring entrance. Closes with Esc or a backdrop tap. */
export function Modal({ title, subtitle, onClose, children, className, testId }: ModalProps) {
  const { t } = useT();
  const titleId = useId();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      className="absolute inset-0 z-50 flex items-end justify-center sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <button
        type="button"
        aria-label={t("common.close")}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/35 backdrop-blur-[6px]"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid={testId}
        initial={{ y: 80, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 60, opacity: 0, scale: 0.97 }}
        transition={springs.soft}
        className={cn(
          "surface relative z-10 m-2 flex max-h-[88%] w-[calc(100%-1rem)] max-w-xl flex-col overflow-hidden rounded-[36px] shadow-[0_0_0_1px_rgba(92,72,62,0.07),0_2px_4px_rgba(92,72,62,0.06),0_24px_48px_-12px_rgba(92,72,62,0.34),0_60px_90px_-30px_rgba(92,72,62,0.3),inset_0_1px_0_#fff]",
          className,
        )}
      >
        <span aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-ink/12 shadow-[inset_0_1px_1px_rgba(53,61,82,0.18)]" />
        <header className="flex items-start justify-between gap-3 px-5 pt-3 pb-3">
          <div>
            <h2 id={titleId} className="text-xl font-extrabold tracking-tight">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <motion.button
            type="button"
            onClick={onClose}
            whileTap={{ scale: 0.88, rotate: 90 }}
            aria-label={t("common.close")}
            data-testid="modal-close"
            className="flex size-11 shrink-0 items-center justify-center rounded-full well text-ink"
          >
            <X size={20} aria-hidden />
          </motion.button>
        </header>
        <div className="scrollbar-none flex-1 overflow-y-auto px-5 pb-6">{children}</div>
      </motion.div>
    </motion.div>
  );
}
