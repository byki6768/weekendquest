/**
 * Gemini model failover order.
 *
 * gemini-2.5-flash is the primary model but is often overloaded ("high demand" / 503 / 429).
 * When a model fails for ANY reason (overload, quota, timeout, empty or invalid output) the request moves on to the
 * next model, in exactly this order, until one of them returns usable data.
 */
export const GEMINI_MODEL_CHAIN: readonly string[] = [
  "gemini-2.5-flash",
  "gemini-3.5-flash",
  "gemini-4-neon",
  "gemini-4-argon",
  "gemini-4-hydrogen",
  "gemini-4-carbon",
];

/** Per-model time limit; a slow model is treated as failed so the next one can take over. */
export const GEMINI_MODEL_TIMEOUT_MS = 30_000;

/** Whole-request budget across all models (keep below the route's maxDuration). */
export const GEMINI_TOTAL_BUDGET_MS = 58_000;

/**
 * Returns the ordered, de-duplicated list of models to try.
 * `GEMINI_MODEL` (optional) is tried first; `GEMINI_MODEL_CHAIN` (optional, comma separated) replaces the default chain.
 */
export function resolveModelChain(env: NodeJS.ProcessEnv = process.env): string[] {
  const custom = (env.GEMINI_MODEL_CHAIN ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const base = custom.length > 0 ? custom : [...GEMINI_MODEL_CHAIN];
  const first = (env.GEMINI_MODEL ?? "").trim();
  return Array.from(new Set(first ? [first, ...base] : base));
}
