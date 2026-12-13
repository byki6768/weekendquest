import { questTexts } from "@/i18n";
import { QUEST_CATEGORY_IDS } from "./categories";
import { QUEST_META } from "./questCatalog";
import type { DayId, Lang, Quest, QuestCategoryId, QuestRequest, Timeframe } from "./types";

export function daysForTimeframe(timeframe: Timeframe, energy: number): DayId[] {
  switch (timeframe) {
    case "fri":
      return ["fri"];
    case "sat":
      return ["sat"];
    case "sun":
      return ["sun"];
    case "weekend":
      return ["sat", "sun"];
    case "fri_sun":
      return ["fri", "sat", "sun"];
    case "ai":
    default:
      // AI's choice: lively energy -> Saturday, calm energy -> Sunday.
      return [energy >= 55 ? "sat" : "sun"];
  }
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** Curated, offline-safe suggestions used when the AI is unavailable or for demo mode. */
export function buildMockQuests(request: QuestRequest): Quest[] {
  const { energy, mbti, lang, timeframe } = request;
  const category: QuestCategoryId = QUEST_CATEGORY_IDS.includes(request.category)
    ? request.category
    : QUEST_CATEGORY_IDS[hashString(`${mbti}${energy}`) % QUEST_CATEGORY_IDS.length];

  const pool = QUEST_META.filter((meta) => meta.category === category).sort(
    (a, b) => Math.abs(a.idealEnergy - energy) - Math.abs(b.idealEnergy - energy),
  );
  const days = daysForTimeframe(timeframe, energy);
  const perDay = days.length === 1 ? 3 : 2;
  const introvert = mbti.toUpperCase().includes("I");
  const texts = questTexts[lang as Lang] ?? questTexts.en;

  const quests: Quest[] = [];
  days.forEach((day, dayIndex) => {
    for (let i = 0; i < perDay; i += 1) {
      const meta = pool[(dayIndex + i) % pool.length];
      const text = texts[meta.id] ?? questTexts.en[meta.id];
      // Light MBTI personalisation: quiet quests get a small boost for introverts, lively ones for extroverts.
      const mbtiBonus = introvert === meta.quiet ? 3 : 0;
      quests.push({
        id: `${meta.id}:${day}`,
        day,
        category: meta.category,
        title: text.title,
        summary: text.summary,
        duration: text.duration,
        budget: text.budget,
        vibeScore: Math.min(99, meta.vibeScore + mbtiBonus),
        steps: text.steps,
        checklist: text.checklist,
        moodTip: text.moodTip,
        photoQuery: meta.photoQuery,
      });
    }
  });
  return quests;
}
