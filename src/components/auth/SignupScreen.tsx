"use client";

import { motion } from "framer-motion";
import { ChevronRight, Mail, Smartphone } from "lucide-react";
import { ScreenHeader } from "@/components/quest/ScreenHeader";
import { useT } from "@/hooks/useT";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";

/** Sign-up chooser: exactly two big buttons - email or mobile number. */
export function SignupScreen() {
  const { t } = useT();
  const navigate = useAppStore((state) => state.navigate);

  const options = [
    { id: "email", icon: Mail, title: t("signup.withEmail"), hint: t("signup.withEmailHint"), tint: "from-[#dfe9ff] to-[#f4f1ff]", screen: "signupEmail" as const },
    { id: "phone", icon: Smartphone, title: t("signup.withPhone"), hint: t("signup.withPhoneHint"), tint: "from-[#ffe7d3] to-[#fff4e8]", screen: "signupPhone" as const },
  ];

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-5 overflow-y-auto px-4 pt-3 pb-8">
      <ScreenHeader title={t("signup.title")} subtitle={t("signup.subtitle")} onBack={() => navigate("login")} />
      <div className="flex flex-col gap-4">
        {options.map(({ id, icon: Icon, title, hint, tint, screen }, index) => (
          <motion.button
            key={id}
            type="button"
            data-testid={`signup-${id}`}
            onClick={() => navigate(screen)}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springs.soft, delay: 0.05 + index * 0.07 }}
            whileTap={{ scale: 0.97 }}
            whileHover={{ y: -2 }}
            className="surface flex min-h-28 items-center gap-4 p-4 text-left"
          >
            <span className={`gloss flex size-16 shrink-0 items-center justify-center rounded-[22px] bg-linear-to-br ${tint} text-ink shadow-soft`}>
              <Icon size={30} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg leading-tight font-extrabold">{title}</span>
              <span className="mt-1 block text-sm text-muted">{hint}</span>
            </span>
            <ChevronRight size={22} className="shrink-0 text-muted" aria-hidden />
          </motion.button>
        ))}
      </div>
    </div>
  );
}
