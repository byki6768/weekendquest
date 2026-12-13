import { NextResponse, type NextRequest } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { buildMockQuests, daysForTimeframe } from "@/lib/mockQuests";
import { aiOutputSchema, questRequestSchema } from "@/lib/schemas";
import { GEMINI_MODEL_TIMEOUT_MS, GEMINI_TOTAL_BUDGET_MS, resolveModelChain } from "@/lib/server/geminiModels";
import { checkRateLimit, clientKey } from "@/lib/server/rateLimit";
import type { Quest, QuestRequest, QuestResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
// Failover across several Gemini models can take longer than a single call.
export const maxDuration = 60;

const LANGUAGE_NAMES = { en: "English", ko: "Korean", ja: "Japanese" } as const;

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    suggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.STRING, enum: ["fri", "sat", "sun"] },
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          duration: { type: Type.STRING },
          budget: { type: Type.STRING },
          vibeScore: { type: Type.INTEGER },
          steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          checklist: { type: Type.ARRAY, items: { type: Type.STRING } },
          moodTip: { type: Type.STRING },
          photoQuery: { type: Type.STRING },
        },
        required: [
          "day",
          "title",
          "summary",
          "duration",
          "budget",
          "vibeScore",
          "steps",
          "checklist",
          "moodTip",
          "photoQuery",
        ],
      },
    },
  },
  required: ["suggestions"],
};

function buildPrompt(request: QuestRequest): string {
  const days = daysForTimeframe(request.timeframe, request.energy);
  const perDay = days.length === 1 ? 3 : 2;
  return [
    "You are the recommendation engine of a cheerful weekend-planning app called Weekend Quest!.",
    `Category: ${request.category}.`,
    `User MBTI: ${request.mbti.toUpperCase()}.`,
    `Energy level: ${request.energy}/100 (10 = exhausted, wants to stay home; 100 = full of energy, wants to be outdoors).`,
    `Days to plan: ${days.join(", ")}. Provide exactly ${perDay} suggestions for EACH day.`,
    `Write ALL user-facing text (title, summary, duration, budget, steps, checklist, moodTip) in ${LANGUAGE_NAMES[request.lang]}.`,
    "Rules:",
    "- steps: exactly 3 short, concrete steps to enjoy the activity.",
    "- checklist: 3 short items to prepare before leaving.",
    "- duration: a short label such as '3 hours'. budget: a short approximate cost with currency.",
    "- vibeScore: integer 60-99 describing how well it fits this user.",
    "- photoQuery: 2-5 ENGLISH words for a stock photo search (no language other than English, no brand names).",
    "- Keep ideas realistic, safe, and friendly. No explicit or dangerous content.",
  ].join("\n");
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Gemini request timed out")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function generateWithModel(ai: GoogleGenAI, model: string, request: QuestRequest, timeoutMs: number): Promise<Quest[]> {
  const result = await withTimeout(
    ai.models.generateContent({
      model,
      contents: buildPrompt(request),
      config: {
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.9,
      },
    }),
    timeoutMs,
  );
  const text = result.text;
  if (!text) throw new Error("Gemini returned an empty response");
  const parsed = aiOutputSchema.parse(JSON.parse(text));
  const counters = new Map<string, number>();
  return parsed.suggestions.map((suggestion) => {
    const index = (counters.get(suggestion.day) ?? 0) + 1;
    counters.set(suggestion.day, index);
    return {
      ...suggestion,
      vibeScore: Math.round(suggestion.vibeScore),
      id: `ai-${request.category}-${suggestion.day}-${index}`,
      category: request.category,
    };
  });
}

/**
 * Tries each model of the failover chain in order (2.5-flash -> 3.5-flash -> neon -> argon -> hydrogen -> carbon).
 * ANY failure (overload, quota, timeout, empty or invalid JSON) moves on to the next model.
 */
async function generateWithGemini(request: QuestRequest, apiKey: string): Promise<{ quests: Quest[]; model: string }> {
  const ai = new GoogleGenAI({ apiKey });
  const startedAt = Date.now();
  const failures: string[] = [];
  for (const model of resolveModelChain()) {
    const remaining = GEMINI_TOTAL_BUDGET_MS - (Date.now() - startedAt);
    if (remaining < 3_000) {
      failures.push(`${model}: skipped (time budget used up)`);
      break;
    }
    try {
      const quests = await generateWithModel(ai, model, request, Math.min(GEMINI_MODEL_TIMEOUT_MS, remaining));
      if (failures.length > 0) console.warn(`[api/quest] ${model} succeeded after: ${failures.join(" | ")}`);
      return { quests, model };
    } catch (error) {
      failures.push(`${model}: ${(error instanceof Error ? error.message : String(error)).slice(0, 120)}`);
    }
  }
  throw new Error(`All Gemini models failed -> ${failures.join(" | ")}`);
}

export async function POST(req: NextRequest) {
  if (!checkRateLimit(`quest:${clientKey(req.headers)}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = questRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const request = parsed.data;

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const { quests, model } = await generateWithGemini(request, apiKey);
      const payload: QuestResponse = { source: "gemini", model, quests };
      return NextResponse.json(payload);
    } catch (error) {
      console.error("[api/quest] Gemini failed, using curated fallback:", error instanceof Error ? error.message : error);
    }
  }

  const payload: QuestResponse = { source: "mock", quests: buildMockQuests(request) };
  return NextResponse.json(payload);
}
