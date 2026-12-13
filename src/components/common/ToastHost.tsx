"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info } from "lucide-react";
import { useT } from "@/hooks/useT";
import { springs } from "@/lib/motion/presets";
import { useAppStore, type ToastItem } from "@/store/useAppStore";

function Toast({ toast }: { toast: ToastItem }) {
  const dismiss = useAppStore((state) => state.dismissToast);
  const { t } = useT();

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), 2600);
    return () => window.clearTimeout(timer);
  }, [dismiss, toast.id]);

  const Icon = toast.kind === "success" ? CheckCircle2 : Info;
  return (
    <motion.div
      layout
      role="status"
      initial={{ opacity: 0, y: -28, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -18, scale: 0.92 }}
      transition={springs.snappy}
      className="pointer-events-auto flex max-w-[92%] items-center gap-2 rounded-full bg-linear-to-b from-[#465069] to-[#2b3247] px-4 py-2.5 text-sm font-bold text-white shadow-lift ring-1 ring-white/10 backdrop-blur"
      data-testid="toast"
    >
      <Icon size={18} className={toast.kind === "success" ? "text-mint" : "text-sun"} aria-hidden />
      <span>{t(toast.messageKey, toast.vars)}</span>
    </motion.div>
  );
}

export function ToastHost() {
  const toasts = useAppStore((state) => state.toasts);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] flex flex-col items-center gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
