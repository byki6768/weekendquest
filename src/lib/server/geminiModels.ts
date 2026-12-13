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
  "gemini-4-argon",
  "gemini-4-hydrogen",
  // Extra models found through the ListModels API (all answer JSON-schema requests).
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemma-4-31b-it",
];

/** Per-model time limit; a slow model is treated as failed so the next one can take over. */
export const GEMINI_MODEL_TIMEOUT_MS = 40_000;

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

/** A model is launched in parallel if the previous one has not answered after this long (it keeps running). */
export const GEMINI_HEDGE_AFTER_MS = 10_000;

/** Errors that will never succeed on a retry (model removed / not allowed / bad request). */
function isPermanentFailure(message: string): boolean {
  return /"code":\s*(400|403|404)\b|no longer available|not found|permission/i.test(message);
}

export interface FailoverResult<T> {
  value: T;
  model: string;
}

/**
 * Runs `attempt` over the models in the given order and resolves with the FIRST valid result.
 *  - A failed model (any error) immediately starts the next model.
 *  - A slow model (no answer after GEMINI_HEDGE_AFTER_MS) does not block: the next model starts in parallel and
 *    whichever answers first wins (the losers are aborted).
 *  - After the whole list was tried once, models that failed for temporary reasons (overload, quota, timeout) get a
 *    second round while time budget remains.
 */
export function runModelFailover<T>(
  models: string[],
  attempt: (model: string, signal: AbortSignal, timeoutMs: number) => Promise<T>,
  options: { budgetMs?: number; perModelMs?: number; hedgeMs?: number } = {},
): Promise<FailoverResult<T>> {
  const budgetMs = options.budgetMs ?? GEMINI_TOTAL_BUDGET_MS;
  const perModelMs = options.perModelMs ?? GEMINI_MODEL_TIMEOUT_MS;
  const hedgeMs = options.hedgeMs ?? GEMINI_HEDGE_AFTER_MS;
  const startedAt = Date.now();
  const queue: { model: string; round: number }[] = [
    ...models.map((model) => ({ model, round: 1 })),
    ...models.map((model) => ({ model, round: 2 })),
  ];
  const permanent = new Set<string>();
  const failures: string[] = [];
  const controllers = new Set<AbortController>();
  let inFlight = 0;
  let finished = false;
  let hedgeTimer: ReturnType<typeof setTimeout> | undefined;

  return new Promise<FailoverResult<T>>((resolve, reject) => {
    const finish = (done: () => void) => {
      if (finished) return;
      finished = true;
      if (hedgeTimer) clearTimeout(hedgeTimer);
      controllers.forEach((controller) => controller.abort());
      done();
    };

    const launchNext = () => {
      if (finished) return;
      if (hedgeTimer) clearTimeout(hedgeTimer);
      const remaining = budgetMs - (Date.now() - startedAt);
      let next = queue.shift();
      while (next && next.round === 2 && permanent.has(next.model)) next = queue.shift();
      if (!next || remaining < 3_000) {
        if (inFlight === 0) {
          finish(() => reject(new Error(`All Gemini models failed -> ${failures.join(" | ")}`)));
        }
        return;
      }
      const { model } = next;
      const controller = new AbortController();
      controllers.add(controller);
      inFlight += 1;
      attempt(model, controller.signal, Math.min(perModelMs, remaining)).then(
        (value) => {
          if (failures.length > 0) console.warn(`[api/quest] ${model} succeeded after: ${failures.join(" | ")}`);
          finish(() => resolve({ value, model }));
        },
        (error: unknown) => {
          const message = (error instanceof Error ? error.message : String(error)).replace(/\s+/g, " ");
          failures.push(`${model}: ${message.slice(0, 100)}`);
          if (isPermanentFailure(message)) permanent.add(model);
          inFlight -= 1;
          controllers.delete(controller);
          launchNext();
        },
      );
      hedgeTimer = setTimeout(launchNext, hedgeMs);
    };

    launchNext();
  });
}
