import en from "./en.json";
import ko from "./ko.json";
import ja from "./ja.json";
import questsEn from "./quests/en.json";
import questsKo from "./quests/ko.json";
import questsJa from "./quests/ja.json";
import type { Lang } from "@/lib/types";

type Dict = { [key: string]: string | Dict };

// All three languages are bundled up front so switching is a pure in-memory lookup (0ms, no reload).
const dictionaries: Record<Lang, Dict> = { en, ko, ja } as Record<Lang, Dict>;

export interface QuestText {
  title: string;
  summary: string;
  duration: string;
  budget: string;
  steps: string[];
  checklist: string[];
  moodTip: string;
}

export const questTexts: Record<Lang, Record<string, QuestText>> = {
  en: questsEn as Record<string, QuestText>,
  ko: questsKo as Record<string, QuestText>,
  ja: questsJa as Record<string, QuestText>,
};

function lookup(dict: Dict, key: string): string | undefined {
  let node: string | Dict | undefined = dict;
  for (const part of key.split(".")) {
    if (node === undefined || typeof node === "string") return undefined;
    node = node[part];
  }
  return typeof node === "string" ? node : undefined;
}

export type TranslateVars = Record<string, string | number>;

export function translate(lang: Lang, key: string, vars?: TranslateVars): string {
  const raw = lookup(dictionaries[lang], key) ?? lookup(dictionaries.en, key) ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export const LANG_LABELS: Record<Lang, string> = { en: "EN", ko: "한국어", ja: "日本語" };
export const LANG_SHORT: Record<Lang, string> = { en: "EN", ko: "KO", ja: "JA" };
