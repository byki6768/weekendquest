import { expect, type Page } from "@playwright/test";

export const STORE_KEY = "weekendquest-state-v1";

export const VIEWPORTS = {
  portrait: { width: 390, height: 780 },
  landscape: { width: 760, height: 450 },
  desktop: { width: 1160, height: 760 },
} as const;

let guestCounter = 0;

/**
 * Opens the app with the tutorial already dismissed (unless `tutorial` is true) and collects console errors.
 * By default a real guest account is created first (same cookie jar as the page), so the app opens signed in at the
 * lobby. Pass `loggedOut: true` to open the visitor lobby preview instead (see `openLogin`).
 */
export async function openApp(
  page: Page,
  options: { tutorial?: boolean; fullMotion?: boolean; loggedOut?: boolean; seed?: Record<string, unknown> } = {},
) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  // Infinite ambient animations make Playwright treat elements as "not stable", so tests default to reduced motion.
  const seed = {
    tutorialSeen: !options.tutorial,
    motionPref: options.fullMotion ? "full" : "reduced",
    ...(options.seed ?? {}),
  } as Record<string, unknown>;

  if (!options.loggedOut) {
    guestCounter += 1;
    const nickname = `T${Date.now().toString(36).slice(-6)}${guestCounter}`;
    const response = await page.request.post("/api/auth/guest", { data: { nickname } });
    const { session } = (await response.json()) as { session: unknown };
    seed.session = session;
    seed.profile ??= { nickname, mbti: "ENFP" };
  }

  await page.addInitScript(
    ([key, state]) => {
      if (!localStorage.getItem(key as string)) {
        localStorage.setItem(key as string, JSON.stringify({ state, version: 1 }));
      }
    },
    [STORE_KEY, seed] as const,
  );
  await page.goto("/");
  await expect(page.getByTestId("splash")).toHaveCount(0);
  return errors;
}

/** Opens the app as a visitor and goes lobby -> login by tapping a card (starting a quest needs an account). */
export async function openLogin(page: Page, options: Parameters<typeof openApp>[1] = {}) {
  const errors = await openApp(page, { ...options, loggedOut: true });
  await expect(page.getByTestId("screen-lobby")).toBeVisible();
  await page.getByTestId("card-hobby").click();
  // Landscape selects a card first and starts it with a separate button.
  const start = page.getByTestId("start-quest");
  if (await start.isVisible()) await start.click();
  await expect(page.getByTestId("screen-login")).toBeVisible();
  return errors;
}

export function unexpectedErrors(errors: string[]) {
  // Missing optional resources (fonts from CDN offline, Pexels placeholders) are not app failures.
  return errors.filter((text) => !/Failed to load resource|favicon|net::ERR|reading .waiting./i.test(text));
}

export async function readState(page: Page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as { state: Record<string, unknown> }).state : null;
  }, STORE_KEY);
}
