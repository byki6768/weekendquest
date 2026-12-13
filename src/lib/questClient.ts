import { buildMockQuests } from "./mockQuests";
import { questResponseSchema } from "./schemas";
import type { QuestRequest, QuestResponse } from "./types";

/**
 * Fetches suggestions from the server route. Any failure (offline, bad key, rate limit, invalid JSON)
 * falls back to curated local data so the flow never dead-ends.
 */
export async function requestQuests(request: QuestRequest, signal?: AbortSignal): Promise<QuestResponse> {
  try {
    const response = await fetch("/api/quest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
    if (!response.ok) throw new Error(`Quest API responded with ${response.status}`);
    const parsed = questResponseSchema.safeParse(await response.json());
    if (!parsed.success) throw new Error("Quest API returned an unexpected shape");
    return parsed.data;
  } catch (error) {
    if (signal?.aborted) throw error;
    return { source: "mock", quests: buildMockQuests(request) };
  }
}
