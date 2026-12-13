import { expect, test } from "@playwright/test";
import { VIEWPORTS, openApp, unexpectedErrors } from "./helpers";

const SHOTS = process.env.E2E_SHOTS ?? "";

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(`layout: ${name}`, () => {
    test.use({ viewport });

    test(`flow works in ${name}`, async ({ page }) => {
      const errors = await openApp(page, { seed: { profile: { nickname: "Tester", mbti: "ENFP" } } });
      const layoutAttr = { portrait: "mobile_portrait", landscape: "mobile_landscape", desktop: "desktop" }[name];
      await expect(page.locator(`[data-layout="${layoutAttr}"]`)).toBeVisible();
      await expect(page.getByTestId("card-list").locator("li")).toHaveCount(7);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-1-lobby.png` });

      if (name === "landscape") {
        await page.getByTestId("card-cafe").click();
        await page.getByTestId("start-quest").click();
      } else {
        await page.getByTestId("card-cafe").click();
      }
      await expect(page.getByTestId("screen-timeframe")).toBeVisible();
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-2-timeframe.png` });
      await page.getByTestId("find-quest").click();
      await expect(page.getByTestId("swipe-card-top")).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(400);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-3-suggestions.png` });

      await page.getByTestId("like-button").click();
      await expect(page.getByTestId("pocket-count")).toHaveText("1");
      await page.getByTestId("swipe-card-top").getByTestId("inspect-guide").click();
      await expect(page.getByTestId("screen-report")).toBeVisible();
      await page.waitForTimeout(500);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-4-report.png` });

      const handle = page.getByTestId("tear-handle");
      await handle.scrollIntoViewIfNeeded();
      await handle.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("ticket")).toHaveAttribute("data-torn", "true");
      await page.waitForTimeout(900);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-5-torn.png` });

      expect(unexpectedErrors(errors)).toEqual([]);
    });

    test(`lab and modals in ${name}`, async ({ page }) => {
      await openApp(page, { seed: { xp: 120, badges: ["fateSeeker"], stamps: [] } });
      await page.getByTestId("floating-menu-button").click();
      await page.getByTestId("menu-lab").click();
      await expect(page.getByTestId("screen-lab")).toBeVisible();
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-6-lab.png` });
      await page.getByTestId("floating-menu-button").click();
      await page.getByTestId("menu-badges").click();
      await expect(page.getByTestId("badges-modal")).toBeVisible();
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-7-badges.png` });
    });
  });
}

test.describe("full motion (hero transition)", () => {
  test.use({ viewport: VIEWPORTS.portrait });

  test("hero clone expands then the screen swaps", async ({ page }) => {
    await openApp(page, { fullMotion: true, seed: { profile: { nickname: "Tester", mbti: "ENFP" } } });
    await page.getByTestId("card-hobby").click({ force: true });
    await expect(page.getByTestId("hero-clone")).toBeVisible();
    await expect(page.getByTestId("screen-timeframe")).toBeVisible({ timeout: 8_000 });
    await expect(page.getByTestId("hero-clone")).toHaveCount(0, { timeout: 8_000 });
  });
});
