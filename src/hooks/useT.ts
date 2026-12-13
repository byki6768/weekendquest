"use client";

import { useCallback } from "react";
import { translate, type TranslateVars } from "@/i18n";
import { useAppStore } from "@/store/useAppStore";

/** Returns a translate function bound to the current language. Updates instantly on language change. */
export function useT() {
  const lang = useAppStore((state) => state.lang);
  const t = useCallback((key: string, vars?: TranslateVars) => translate(lang, key, vars), [lang]);
  return { t, lang };
}
