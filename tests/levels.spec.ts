import { expect, test } from "@playwright/test";
import { VIEWPORTS, openApp, readState, unexpectedErrors } from "./helpers";

test.describe("level titles and unlockable rewards", () => {
  test.use({ viewport: VIEWPORTS.portrait });

  test("level 1 shows a title and locks higher rewards", async ({ page }) => {
    const errors = await openApp(page);
    await expect(page.getByTestId("level-title")).toHaveText("Rookie Explorer");

    await page.getByTestId("xp-meter").click();
    const modal = page.getByTestId("levels-modal");
    await expect(modal).toBeVisible();
    await expect(page.getByTestId("levels-current-title")).toHaveText("Rookie Explorer");

    await expect(page.getByTestId("theme-classic")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("theme-sorbet")).toBeDisabled();
    await expect(page.getByTestId("art-1")).toBeEnabled();
    await expect(page.getByTestId("art-6")).toBeDisabled();
    await expect(page.getByTestId("title-row-1")).toHaveAttribute("data-reached", "true");
    await expect(page.getByTestId("title-row-2")).toHaveAttribute("data-reached", "false");

    await page.getByTestId("modal-close").click();
    await expect(modal).toHaveCount(0);
    expect(unexpectedErrors(errors)).toEqual([]);
  });

  test("the lobby shows the 2x brand logo and it stays inside the screen", async ({ page }) => {
    await openApp(page);
    const mark = page.getByTestId("logo-mark");
    const box = await mark.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(78);
    await expect(page.getByTestId("brand-mark")).toHaveAttribute("data-size", "lg");
    const brand = await page.getByTestId("brand-mark").boundingBox();
    const lang = await page.getByTestId("lang-en").boundingBox();
    // The wordmark must not run under the language toggle.
    expect((brand?.x ?? 0) + (brand?.width ?? 0)).toBeLessThanOrEqual((lang?.x ?? 0) + 1);
    await expect(page.getByText("Weekend", { exact: true }).first()).toBeVisible();
  });

  test("a locked theme cannot be forced through the store", async ({ page }) => {
    await openApp(page);
    await page.getByTestId("xp-meter").click();
    await page.getByTestId("theme-sorbet").click({ force: true });
    expect((await readState(page))?.cardTheme ?? "classic").toBe("classic");
  });

  test("level 3 unlocks a card theme and HUD scenes that can be picked", async ({ page }) => {
    const errors = await openApp(page, { seed: { xp: 400 } });
    await expect(page.getByTestId("level-title")).toHaveText("Cozy Planner");

    await page.getByTestId("xp-meter").click();
    await expect(page.getByTestId("theme-cotton")).toBeEnabled();
    await expect(page.getByTestId("theme-sunset")).toBeDisabled();

    // Apply the Cotton Candy theme: card 01 turns pink (#FFCFE3 -> rgb(255, 207, 227)).
    await page.getByTestId("theme-cotton").click();
    await expect(page.getByTestId("theme-cotton")).toHaveAttribute("aria-pressed", "true");
    expect((await readState(page))?.cardTheme).toBe("cotton");
    const cardBackground = page.getByTestId("card-aiChoice").locator(":scope > div").first();
    await expect(cardBackground).toHaveCSS("background-image", /rgb\(255, 207, 227\)/);

    // Pin the cat scene (index 10 unlocks at level 3), then go back to random.
    await page.getByTestId("art-10").click();
    await expect(page.getByTestId("art-10")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("modal-close").click();
    await expect(page.getByTestId("hud-art").locator("svg")).toHaveAttribute("data-art", "cat");

    await page.getByTestId("xp-meter").click();
    await page.getByTestId("art-random").click();
    await expect(page.getByTestId("art-random")).toHaveAttribute("aria-pressed", "true");
    expect((await readState(page))?.hudArt ?? null).toBeNull();
    expect(unexpectedErrors(errors)).toEqual([]);
  });

  test("the random HUD scene only comes from unlocked scenes", async ({ page }) => {
    await openApp(page);
    const session = (await readState(page))?.session;
    for (let run = 0; run < 4; run += 1) {
      const fresh = await page.context().newPage();
      await fresh.setViewportSize(VIEWPORTS.portrait);
      await fresh.addInitScript(
        (state) => localStorage.setItem("weekendquest-state-v1", JSON.stringify({ state, version: 1 })),
        { tutorialSeen: true, motionPref: "reduced", session },
      );
      await fresh.goto("/");
      const name = await fresh.getByTestId("hud-art").locator("svg").getAttribute("data-art");
      expect(["picnic", "camping", "balloon", "beach", "coffee"]).toContain(name);
      await fresh.close();
    }
  });
});
