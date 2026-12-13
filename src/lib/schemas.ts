import { z } from "zod";

export const questCategorySchema = z.enum(["hobby", "friends", "movie", "domestic", "overseas", "cafe"]);
export const timeframeSchema = z.enum(["ai", "fri", "sat", "sun", "weekend", "fri_sun"]);
export const langSchema = z.enum(["en", "ko", "ja"]);
export const daySchema = z.enum(["fri", "sat", "sun"]);

export const questRequestSchema = z.object({
  category: questCategorySchema,
  mbti: z.string().regex(/^[EI][NS][FT][PJ]$/i),
  energy: z.number().min(0).max(100),
  timeframe: timeframeSchema,
  lang: langSchema,
});

/** One suggestion as returned by the AI (before ids are assigned). */
export const aiSuggestionSchema = z.object({
  day: daySchema,
  title: z.string().min(1).max(120),
  summary: z.string().min(1).max(400),
  duration: z.string().min(1).max(40),
  budget: z.string().min(1).max(40),
  vibeScore: z.number().min(0).max(100),
  steps: z.array(z.string().min(1).max(240)).length(3),
  checklist: z.array(z.string().min(1).max(160)).min(2).max(5),
  moodTip: z.string().min(1).max(240),
  photoQuery: z.string().min(1).max(80),
});

export const aiOutputSchema = z.object({
  suggestions: z.array(aiSuggestionSchema).min(1).max(9),
});

export const questSchema = aiSuggestionSchema.extend({
  id: z.string().min(1),
  category: questCategorySchema,
});

export const questResponseSchema = z.object({
  source: z.enum(["gemini", "mock"]),
  model: z.string().optional(),
  quests: z.array(questSchema).min(1),
});
