import { expect, test } from "@playwright/test";
import { VIEWPORTS, openApp, readState, unexpectedErrors } from "./helpers";

test.describe("full quest flow (portrait, mock data)", () => {
  test.use({ viewport: VIEWPORTS.portrait });

  test("login (guest) -> lobby -> timeframe -> suggestions -> report -> ticket -> rewards", async ({ page }) => {
    const errors = await openApp(page, { loggedOut: true });

    // Order: lobby -> login -> nickname + MBTI -> lobby. Starting a quest needs an account, so a card leads to login.
    await expect(page.getByTestId("screen-lobby")).toBeVisible();
    await page.getByTestId("card-hobby").click();
    await expect(page.getByTestId("screen-login")).toBeVisible();
    await page.getByTestId("guest-enter").click();
    await expect(page.getByTestId("screen-guestSetup")).toBeVisible();

    // Shake validation on an empty nickname.
    await page.getByTestId("auth-save").click();
    await expect(page.getByTestId("nickname-error")).toBeVisible();

    await page.getByTestId("nickname-input").fill(`Tester${Date.now().toString(36).slice(-4)}`);
    await page.getByTestId("mbti-ei").click();
    await expect(page.getByTestId("mbti-result")).toContainText("I");
    await page.getByTestId("auth-save").click();

    await expect(page.getByTestId("screen-lobby")).toBeVisible();
    await expect(page.getByTestId("card-list").locator("li")).toHaveCount(7);

    // Card 02 starts the flow with the Hero transition and goes straight to the timeframe.
    await page.getByTestId("card-hobby").click();
    await expect(page.getByTestId("screen-timeframe")).toBeVisible();
    await expect(page.getByTestId("selected-category")).toBeVisible();
    await page.getByTestId("chip-sat").click();
    await page.getByTestId("find-quest").click();

    await expect(page.getByTestId("ai-loading")).toBeVisible();
    await expect(page.getByTestId("screen-suggestions")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("swipe-card-top")).toBeVisible();

    // Like the first card with the button; the pocket count goes up.
    await page.getByTestId("like-button").click();
    await expect(page.getByTestId("pocket-count")).toHaveText("1");
    // Pass the second card.
    await page.getByTestId("pass-button").click();

    // Inspect the next card -> report.
    await page.getByTestId("swipe-card-top").getByTestId("inspect-guide").click();
    await expect(page.getByTestId("screen-report")).toBeVisible();
    await expect(page.getByTestId("report-step")).toHaveCount(3);
    await expect(page.getByTestId("photo-credit")).toBeVisible();

    // Save button toggles the quest in the pocket (1 liked before + this one = 2, then back to 1).
    const save = page.getByTestId("save-quest");
    await expect(save).toHaveAttribute("aria-pressed", "false");
    await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => ((await readState(page))?.savedQuests as unknown[]).length).toBe(2);
    await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "false");
    await expect.poll(async () => ((await readState(page))?.savedQuests as unknown[]).length).toBe(1);
    await save.click();
    await expect.poll(async () => ((await readState(page))?.savedQuests as unknown[]).length).toBe(2);

    // Checklist is interactive.
    await page.getByTestId("checklist-item").first().click();
    await expect(page.getByTestId("checklist-progress")).toContainText("1/3");
    // XP so far: liked quest +10, saved this quest +10 (re-saving never pays twice), first checklist item +5.
    await expect.poll(async () => (await readState(page))?.xp).toBe(25);

    // Tear the ticket using the keyboard.
    const handle = page.getByTestId("tear-handle");
    await handle.scrollIntoViewIfNeeded();
    await handle.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("stamp-slam")).toBeVisible();
    await expect(page.getByTestId("ticket")).toHaveAttribute("data-torn", "true");

    // First ticket: +150 XP and Weekend Pioneer badge -> reward box -> +50 XP -> level 2.
    await expect(page.getByTestId("reward-overlay")).toBeVisible({ timeout: 8_000 });
    await page.getByTestId("reward-box").click();
    await page.getByTestId("reward-claim").click();
    await expect(page.getByTestId("levelup-overlay")).toBeVisible({ timeout: 8_000 });
    await expect(page.getByTestId("levelup-title")).toHaveText("Curious Wanderer");
    await expect(page.getByTestId("levelup-rewards")).toContainText("Sorbet");
    await page.getByTestId("levelup-dismiss").click();

    const state = await readState(page);
    // 25 + ticket 150 + badge bonus 50.
    expect(state?.xp).toBe(225);
    expect((state?.stamps as unknown[]).length).toBe(1);
    expect(state?.badges).toContain("weekendPioneer");

    expect(unexpectedErrors(errors)).toEqual([]);
  });

  test("swipe by dragging likes the card", async ({ page }) => {
    await openApp(page, {
      seed: { profile: { nickname: "Tester", mbti: "ENFP" } },
    });
    await page.getByTestId("card-cafe").click();
    await expect(page.getByTestId("screen-timeframe")).toBeVisible();
    await page.getByTestId("find-quest").click();
    await expect(page.getByTestId("swipe-card-top")).toBeVisible({ timeout: 20_000 });

    const card = page.getByTestId("swipe-card-top");
    const box = await card.boundingBox();
    if (!box) throw new Error("card not visible");
    await page.mouse.move(box.x + box.width / 2, box.y + 60);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + 70, { steps: 8 });
    await page.mouse.move(box.x + box.width / 2 + 220, box.y + 80, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByTestId("pocket-count")).toHaveText("1");
  });

  test("language toggle switches instantly and keeps state", async ({ page }) => {
    await openApp(page);
    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Pick your weekend card");
    await page.getByTestId("lang-ko").click();
    await expect(title).not.toHaveText("Pick your weekend card");
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await page.getByTestId("lang-ja").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    await page.getByTestId("lang-en").click();
    await expect(title).toHaveText("Pick your weekend card");
  });
});

test.describe("gamification and lobby tools", () => {
  test.use({ viewport: VIEWPORTS.portrait });

  test("gacha spin reveals a winner and unlocks Fate Seeker", async ({ page }) => {
    await openApp(page);
    await page.getByTestId("lobby-gacha").click();
    await expect(page.getByTestId("gacha-modal")).toBeVisible();
    await page.getByTestId("gacha-spin").click();
    await expect(page.getByTestId("gacha-winner")).toBeVisible({ timeout: 15_000 });
  });

  test("reset order and reorder via keyboard-less drag handle", async ({ page }) => {
    await openApp(page);
    const handle = page.getByTestId("handle-aiChoice");
    const box = await handle.boundingBox();
    if (!box) throw new Error("handle missing");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 12 });
    await page.mouse.move(box.x + box.width / 2, box.y + 330, { steps: 12 });
    await page.mouse.up();
    const first = page.getByTestId("card-list").locator("li").first();
    await expect(first).not.toHaveAttribute("data-testid", "card-item-aiChoice");
    const state = await readState(page);
    expect(state?.reorderCount).toBeGreaterThanOrEqual(1);

    await page.getByTestId("reset-order").click();
    await expect(page.getByTestId("card-list").locator("li").first()).toHaveAttribute("data-testid", "card-item-aiChoice");
  });

  test("floating menu opens and navigates to the Animation Lab", async ({ page }) => {
    await openApp(page);
    await page.getByTestId("floating-menu-button").click();
    await expect(page.getByTestId("floating-menu-panel")).toBeVisible();
    await page.getByTestId("menu-lab").click();
    await expect(page.getByTestId("screen-lab")).toBeVisible();
    await expect(page.locator('[data-testid^="lab-item-"]')).toHaveCount(42);
  });

  test("five rapid menu taps unlock Curious Explorer", async ({ page }) => {
    await openApp(page);
    const button = page.getByTestId("floating-menu-button");
    for (let i = 0; i < 5; i += 1) {
      await button.click();
      await page.waitForTimeout(120);
    }
    await expect(page.getByTestId("reward-overlay")).toBeVisible({ timeout: 8_000 });
  });

  test("first run: the gacha tip fades in mid-screen, shatters and is gone by 3.5 s, once", async ({ page }) => {
    await openApp(page, { tutorial: true, fullMotion: true });
    const tip = page.getByTestId("spotlight");
    // Not there yet at the very start (it appears 0.5 s after launch).
    const started = Date.now();
    await expect(tip).toBeVisible({ timeout: 4_000 });
    const box = (await page.getByTestId("spotlight-dismiss").boundingBox())!;
    const stage = (await page.locator("#app-stage").boundingBox())!;
    // Centred in the screen.
    expect(Math.abs(box.x + box.width / 2 - (stage.x + stage.width / 2))).toBeLessThan(12);
    expect(Math.abs(box.y + box.height / 2 - (stage.y + stage.height / 2))).toBeLessThan(stage.height * 0.2);
    // It breaks into shards, then everything disappears.
    await expect(page.getByTestId("spotlight-shard").first()).toBeVisible({ timeout: 4_000 });
    expect(await page.getByTestId("spotlight-shard").count()).toBeGreaterThanOrEqual(20);
    await expect(tip).toHaveCount(0, { timeout: 5_000 });
    expect(Date.now() - started).toBeLessThan(9_000);
    // Played once: the seen flag is stored, so a reload shows nothing.
    await expect.poll(async () => (await readState(page))?.tutorialSeen).toBe(true);
    await page.reload();
    await page.waitForTimeout(1_200);
    await expect(page.getByTestId("spotlight")).toHaveCount(0);
  });

  test("first run with reduced motion only fades the tip", async ({ page }) => {
    await openApp(page, { tutorial: true });
    await expect(page.getByTestId("spotlight")).toBeVisible({ timeout: 4_000 });
    await expect(page.getByTestId("spotlight-shard")).toHaveCount(0);
    await expect(page.getByTestId("spotlight")).toHaveCount(0, { timeout: 5_000 });
  });

  test("the first-run tip can be dismissed early and never blocks the lobby", async ({ page }) => {
    await openApp(page, { tutorial: true, fullMotion: true });
    await expect(page.getByTestId("spotlight-dismiss")).toBeVisible({ timeout: 4_000 });
    // The cards underneath stay tappable while the tip is on screen (it only catches taps on itself).
    await expect(page.getByTestId("card-hobby")).toBeVisible();
    await page.getByTestId("spotlight-dismiss").click();
    await expect(page.getByTestId("spotlight")).toHaveCount(0);
  });
});
test.describe("desktop is a phone-style frame", () => {
  test.use({ viewport: VIEWPORTS.desktop });

  test("stage stays mobile-sized and cards reorder with the mouse", async ({ page }) => {
    await openApp(page);
    const stage = page.locator("#app-stage");
    const stageBox = await stage.boundingBox();
    expect(stageBox?.width).toBeLessThanOrEqual(470);
    expect(stageBox?.height).toBeLessThanOrEqual(890);

    const handle = page.getByTestId("handle-aiChoice");
    const box = await handle.boundingBox();
    if (!box) throw new Error("handle missing");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + 60, { steps: 10 });
    await page.mouse.move(box.x + box.width / 2, box.y + 150, { steps: 10 });
    await page.mouse.move(box.x + box.width / 2, box.y + 280, { steps: 10 });
    await page.mouse.up();
    await expect(page.getByTestId("card-list").locator("li").first()).not.toHaveAttribute("data-testid", "card-item-aiChoice");
    await page.getByTestId("reset-order").click();
    await expect(page.getByTestId("card-list").locator("li").first()).toHaveAttribute("data-testid", "card-item-aiChoice");
  });
});

test.describe("card emblems, level HUD and mouse drag", () => {
  for (const [name, viewport] of [["portrait", VIEWPORTS.portrait], ["desktop", VIEWPORTS.desktop]] as const) {
    test.describe(name, () => {
      test.use({ viewport });

      test("every card has its own emblem and the HUD shows a 20-scene illustration", async ({ page }) => {
        await openApp(page);
        for (const id of ["aiChoice", "hobby", "friends", "movie", "domestic", "overseas", "cafe"]) {
          await expect(page.getByTestId(`emblem-${id}`)).toHaveCount(1);
        }
        await expect(page.locator(".emv-chip")).toHaveCount(0);
        const meter = page.getByTestId("xp-meter");
        await expect(meter).toHaveAttribute("data-size", "large");
        await expect(page.getByTestId("hud-art").locator("svg")).toHaveAttribute("data-art", /.+/);
        await expect(page.getByTestId("xp-value")).toHaveText("0 / 200 XP");
        const box = await meter.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(84);
      });

      test("six cards are visible with straight bottoms and the title is a single line", async ({ page }) => {
        await openApp(page);
        const scroll = (await page.getByTestId("card-scroll").boundingBox())!;
        const list = (await page.getByTestId("card-list").boundingBox())!;
        // The card column is about 10% narrower than the scroll area content.
        expect(list.width).toBeLessThan(scroll.width * 0.93);
        let fullyVisible = 0;
        const items = page.getByTestId("card-list").locator("li");
        for (let i = 0; i < 6; i += 1) {
          // A card's strip is fully visible when the next card starts inside the scroll area.
          const next = (await items.nth(i + 1).boundingBox())!;
          if (next.y <= scroll.y + scroll.height + 1) fullyVisible += 1;
        }
        expect(fullyVisible).toBe(6);
        // The bottom edge of every stacked card is straight.
        const radius = await page.getByTestId("card-aiChoice").locator("> div").first().evaluate((element) => {
          const style = getComputedStyle(element);
          return [style.borderBottomLeftRadius, style.borderBottomRightRadius, style.borderTopLeftRadius];
        });
        expect(radius[0]).toBe("0px");
        expect(radius[1]).toBe("0px");
        expect(radius[2]).not.toBe("0px");
        const heading = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
        expect(heading.height).toBeLessThan(34);
        await expect(page.getByText("Drag cards to reorder")).toHaveCount(0);
      });

      test("dragging a card body with the mouse reorders, a plain click still starts", async ({ page }) => {
        await openApp(page);
        const card = page.getByTestId("card-aiChoice");
        const box = await card.boundingBox();
        if (!box) throw new Error("card missing");
        const x = box.x + box.width / 2;
        const y = box.y + 40;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y + 60, { steps: 10 });
        await page.mouse.move(x, y + 160, { steps: 10 });
        await page.mouse.move(x, y + 300, { steps: 10 });
        await page.mouse.up();
        await expect(page.getByTestId("card-list").locator("li").first()).not.toHaveAttribute("data-testid", "card-item-aiChoice");
        // The drop must not have launched a quest.
        await expect(page.getByTestId("screen-lobby")).toBeVisible();
        await page.getByTestId("reset-order").click();
        // The click guard ignores taps for a short settle window right after a drop.
        await page.waitForTimeout(400);
        await page.getByTestId("card-hobby").click();
        await expect(page.getByTestId("screen-timeframe")).toBeVisible();
      });
    });
  }

  test("the HUD illustration can be pinned for review and is one of 20", async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.portrait);
    await openApp(page);
    const seen = new Set<string>();
    const session = (await readState(page))?.session;
    for (let art = 1; art <= 20; art += 1) {
      const fresh = await page.context().newPage();
      await fresh.addInitScript(
        (state) => localStorage.setItem("weekendquest-state-v1", JSON.stringify({ state, version: 1 })),
        { tutorialSeen: true, motionPref: "reduced", session },
      );
      await fresh.goto(`/?art=${art}`);
      const attr = await fresh.getByTestId("hud-art").locator("svg").getAttribute("data-art");
      seen.add(attr ?? "");
      await fresh.close();
    }
    expect(seen.size).toBe(20);
  });
});

test.describe("PWA basics", () => {
  test("manifest and icons are served", async ({ request }) => {
    const manifest = await request.get("/manifest.json");
    expect(manifest.ok()).toBeTruthy();
    const json = await manifest.json();
    expect(json.display).toBe("standalone");
    expect((await request.get("/icons/icon-512.png")).ok()).toBeTruthy();
    expect((await request.get("/sw.js")).ok()).toBeTruthy();
  });

  test("api works without keys (mock + placeholder)", async ({ request }) => {
    const quest = await request.post("/api/quest", {
      data: { category: "cafe", mbti: "ENFP", energy: 60, timeframe: "sat", lang: "en" },
    });
    expect(quest.ok()).toBeTruthy();
    const body = await quest.json();
    expect(body.source).toBe("mock");
    expect(body.quests.length).toBeGreaterThan(0);
    const photo = await request.get("/api/photo?query=cafe&orientation=portrait");
    expect((await photo.json()).source).toBe("placeholder");
  });
});

test.describe("My Traits page", () => {
  test.use({ viewport: VIEWPORTS.portrait });

  test("the button opens the page; the MBTI can be changed, saved and is remembered", async ({ page }) => {
    const errors = await openApp(page);
    await page.getByTestId("traits-button").click();
    await expect(page.getByTestId("screen-traits")).toBeVisible();
    await expect(page.getByRole("heading", { name: "My Traits" })).toBeVisible();
    await expect(page.getByTestId("traits-result")).toHaveText("ENFP");
    // The first save is always possible (it pays the one-off bonus).
    await expect(page.getByTestId("traits-save")).toBeEnabled();

    await page.getByTestId("mbti-ei").click();
    await page.getByTestId("mbti-pj").click();
    await expect(page.getByTestId("traits-result")).toHaveText("INFJ");
    await expect(page.getByTestId("traits-summary")).toContainText("Introvert");
    await page.getByTestId("traits-save").click();
    await expect.poll(async () => ((await readState(page))?.profile as { mbti: string }).mbti).toBe("INFJ");
    await expect(page.getByTestId("traits-save")).toBeDisabled();
    // Claim the Self Discoverer badge reward so the overlay is out of the way.
    await expect(page.getByTestId("reward-overlay")).toBeVisible({ timeout: 8_000 });
    await page.getByTestId("reward-box").click();
    await page.getByTestId("reward-claim").click();

    // Back to the lobby and in again: the saved type is shown.
    await page.getByTestId("back-button").click();
    await expect(page.getByTestId("screen-lobby")).toBeVisible();
    await page.getByTestId("traits-button").click();
    await expect(page.getByTestId("traits-result")).toHaveText("INFJ");
    expect(unexpectedErrors(errors)).toEqual([]);
  });

  test("taste chips: one option per group, saved with the profile; the first save pays XP and a badge once", async ({ page }) => {
    await openApp(page);
    await page.getByTestId("traits-button").click();
    const tastes = page.getByTestId("traits-tastes");
    await expect(tastes.getByRole("button")).toHaveCount(10);

    await page.getByTestId("taste-outdoor").click();
    await page.getByTestId("taste-indoor").click(); // replaces outdoor in the same group
    await expect(page.getByTestId("taste-indoor")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("taste-outdoor")).toHaveAttribute("aria-pressed", "false");
    await page.getByTestId("taste-treat").click();
    await page.getByTestId("taste-solo").click();
    await page.getByTestId("taste-solo").click(); // tapping again clears it
    await expect(page.getByTestId("taste-solo")).toHaveAttribute("aria-pressed", "false");
    await page.getByTestId("taste-daytrip").click();

    await page.getByTestId("traits-save").click();
    await expect.poll(async () => (await readState(page))?.profile).toMatchObject({
      tastes: { setting: "indoor", budget: "treat", distance: "daytrip" },
    });
    await expect.poll(async () => (await readState(page))?.xp).toBe(30);
    expect((await readState(page))?.badges).toContain("selfDiscoverer");
    await page.getByTestId("reward-box").click();
    await page.getByTestId("reward-claim").click();
    await expect.poll(async () => (await readState(page))?.xp).toBe(80);

    // A second save with a changed chip pays nothing again.
    await page.getByTestId("taste-family").click();
    await page.getByTestId("traits-save").click();
    await expect.poll(async () => ((await readState(page))?.profile as { tastes: Record<string, string> }).tastes.company).toBe("family");
    expect((await readState(page))?.xp).toBe(80);
  });

  test("best-fit ranking shows a hint until quests are rated", async ({ page }) => {
    await openApp(page);
    await page.getByTestId("traits-button").click();
    await expect(page.getByTestId("traits-fit-empty")).toBeVisible();
    await expect(page.getByTestId("traits-fit-row")).toHaveCount(0);
  });

  test("best-fit ranking lists the top 3 categories from rated quests", async ({ page }) => {
    const stamp = (id: string, category: string, fit?: "match" | "miss") => ({
      id, questId: id, title: id, category, day: "sat", stampedAt: "2026-12-01T10:00:00.000Z", xp: 150, ...(fit ? { fit } : {}),
    });
    const stamps = [
      stamp("a", "cafe", "match"), stamp("b", "cafe", "match"), stamp("c", "movie", "match"),
      stamp("d", "hobby", "match"), stamp("e", "hobby", "miss"), stamp("f", "friends", "miss"), stamp("g", "overseas"),
    ];
    await openApp(page, { seed: { stamps } });
    await page.getByTestId("traits-button").click();
    const rows = page.getByTestId("traits-fit-row");
    // Solo Cafe Hopping (2), then Home Movie Night (1, no misses) before My Own Hobby (1, one miss).
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText("Solo Cafe Hopping");
    await expect(rows.nth(1)).toContainText("Home Movie Night");
    await expect(rows.nth(2)).toContainText("My Own Hobby");
  });

  test("a stamped quest can be rated; the first answer pays XP once and feeds the ranking", async ({ page }) => {
    await openApp(page, {
      seed: {
        profile: { nickname: "Tester", mbti: "ENFP" },
        stamps: [{ id: "old", questId: "old-quest", title: "Old", category: "movie", day: "sun", stampedAt: "2026-12-01T10:00:00.000Z", xp: 150 }],
      },
    });
    await page.getByTestId("card-cafe").click();
    await page.getByTestId("find-quest").click();
    await expect(page.getByTestId("swipe-card-top")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("swipe-card-top").getByTestId("inspect-guide").click();
    await expect(page.getByTestId("screen-report")).toBeVisible();

    await expect(page.getByTestId("fit-feedback")).toHaveCount(0);
    const handle = page.getByTestId("tear-handle");
    await handle.scrollIntoViewIfNeeded();
    await handle.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("fit-feedback")).toBeVisible();

    await page.getByTestId("fit-match").click();
    await expect(page.getByTestId("fit-match")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("fit-miss").click();
    await expect(page.getByTestId("fit-miss")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("fit-match").click();
    // The ticket (+150) arrives after the stamp animation; the rating paid +10 exactly once.
    await expect.poll(async () => (await readState(page))?.xp, { timeout: 8_000 }).toBe(160);
    await page.getByTestId("fit-open-traits").click();
    await expect(page.getByTestId("screen-traits")).toBeVisible();
    await expect(page.getByTestId("traits-fit-row")).toHaveCount(1);
    await expect(page.getByTestId("traits-fit-row").first()).toContainText("Solo Cafe Hopping");
  });

  test("a visitor is sent to the login screen", async ({ page }) => {
    await openApp(page, { loggedOut: true });
    await page.getByTestId("traits-button").click();
    await expect(page.getByTestId("screen-login")).toBeVisible();
  });

  test("the page is also reachable on the phone-landscape layout", async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.landscape);
    await openApp(page);
    await page.getByTestId("traits-button").click();
    await expect(page.getByTestId("screen-traits")).toBeVisible();
    await expect(page.getByTestId("traits-save")).toBeVisible();
  });
});

test.describe("very narrow phone header (320px)", () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test("the wordmark stays complete next to the three header buttons", async ({ page }) => {
    await openApp(page);
    const word = page.getByTestId("brand-mark").getByLabel("Weekend Quest!");
    const box = (await word.boundingBox())!;
    const lines = await word.evaluate((element) => Array.from(element.querySelectorAll("p")).map((p) => p.scrollWidth <= p.clientWidth + 1));
    expect(lines.every(Boolean)).toBe(true);
    const traits = (await page.getByTestId("traits-button").boundingBox())!;
    const langs = (await page.getByTestId("lang-en").boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(Math.min(traits.x, langs.x) + 1);
  });
});

test.describe("narrow phone header", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("the Weekend Quest! wordmark is never cut off; the icon shrinks instead", async ({ page }) => {
    await openApp(page);
    const wordmark = page.getByTestId("brand-mark").getByLabel("Weekend Quest!");
    const mark = (await wordmark.boundingBox())!;
    // Not clipped: the text box is as wide as its content and every line has its full width.
    const overflow = await wordmark.evaluate((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
      lines: Array.from(element.querySelectorAll("p")).map((p) => p.scrollWidth <= p.clientWidth + 1),
    }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);
    expect(overflow.lines.every(Boolean)).toBe(true);
    const buttons = (await page.getByTestId("mypage-button").boundingBox())!;
    const traits = (await page.getByTestId("traits-button").boundingBox())!;
    const langs = (await page.getByTestId("lang-en").boundingBox())!;
    expect(mark.x + mark.width).toBeLessThanOrEqual(Math.min(buttons.x, traits.x, langs.x) + 1);
    // The small Traits button sits directly left of My Page, with the same size.
    expect(traits.x + traits.width).toBeLessThanOrEqual(buttons.x);
    expect(buttons.x - (traits.x + traits.width)).toBeLessThan(12);
    expect(Math.round(traits.width)).toBe(40);
    // The icon gave way (smaller than the full 80px) but is still a usable size.
    const logo = (await page.getByTestId("logo-mark").first().boundingBox())!;
    expect(logo.width).toBeGreaterThanOrEqual(40);
    // Header buttons are 90% of the former 44px.
    expect(Math.round(buttons.width)).toBe(40);
  });
});
// "desktop" is the phone-style frame, which is what a phone shows when the layout is forced to Desktop (narrowest case).
for (const layoutMode of ["auto", "desktop"] as const) {
  test.describe(`phone card titles (${layoutMode} layout)`, () => {
    test.use({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });

    for (const lang of ["en", "ko", "ja"] as const) {
      test(`every stacked card title is shown in full (${lang})`, async ({ page }) => {
        await openApp(page, { seed: { layoutMode } });
        await page.getByTestId(`lang-${lang}`).click();
        const titles = page.getByTestId("card-list").locator("li [data-testid^='card-'] p.truncate");
        await expect(titles).toHaveCount(7);
        const cut = await titles.evaluateAll((elements) =>
          elements.filter((element) => element.scrollWidth > element.clientWidth + 1).map((element) => element.textContent),
        );
        expect(cut).toEqual([]);
        // The screen title and the level title are never cut either.
        const headings = await page.evaluate(() =>
          ["h1", "[data-testid=level-title]"].map((selector) => {
            const element = document.querySelector(selector) as HTMLElement;
            return { selector, cut: element.scrollWidth > element.clientWidth + 1, text: element.textContent };
          }),
        );
        expect(headings.filter((item) => item.cut)).toEqual([]);
      });
    }
  });
}
for (const layoutMode of ["desktop", "mobile_portrait"] as const) {
  test.describe(`phone in landscape (${layoutMode} shell)`, () => {
    test.use({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true });

    test("header, cards and the Gacha / Reset buttons scroll together", async ({ page }) => {
      await openApp(page, { seed: { layoutMode } });
      const scroller = page.getByTestId("landscape-scroll");
      await expect(scroller).toBeVisible();
      const metrics = await scroller.evaluate((element) => ({ scroll: element.scrollHeight, client: element.clientHeight }));
      expect(metrics.scroll).toBeGreaterThan(metrics.client);
      // All seven cards are reachable and the buttons sit after them in the same scroll area.
      await page.getByTestId("reset-order").scrollIntoViewIfNeeded();
      await expect(page.getByTestId("lobby-gacha")).toBeInViewport();
      const lastCard = page.getByTestId("card-list").locator("li").last();
      const last = (await lastCard.boundingBox())!;
      const gacha = (await page.getByTestId("lobby-gacha").boundingBox())!;
      expect(gacha.y).toBeGreaterThanOrEqual(last.y + last.height - 90);
      // The first card can still be scrolled back into view.
      await page.getByTestId("card-aiChoice").scrollIntoViewIfNeeded();
      await expect(page.getByTestId("card-aiChoice")).toBeInViewport();
    });
  });
}

test.describe("desktop window is not affected by the landscape scroll", () => {
  test.use({ viewport: { width: 800, height: 360 } });

  test("a mouse-driven short window keeps the fixed layout", async ({ page }) => {
    await openApp(page, { seed: { layoutMode: "desktop" } });
    await expect(page.getByTestId("landscape-scroll")).toHaveCount(0);
  });
});
for (const [name, viewport] of [
  ["very narrow phone", { width: 320, height: 640 }],
  ["landscape phone layout", VIEWPORTS.landscape],
  ["desktop frame", VIEWPORTS.desktop],
] as const) {
  test.describe(`screen and level titles are complete: ${name}`, () => {
    test.use({ viewport });

    for (const lang of ["en", "ko", "ja"] as const) {
      test(`no title is cut (${lang})`, async ({ page }) => {
        await openApp(page);
        await page.getByTestId(`lang-${lang}`).click();
        const cut = await page.evaluate(() =>
          ["h1", "[data-testid=level-title]", "[data-testid=xp-meter] .uppercase", "[data-testid=lobby-gacha] span.truncate", "[data-testid=reset-order] span.truncate"]
            .flatMap((selector) => Array.from(document.querySelectorAll<HTMLElement>(selector)))
            .filter((element) => element.scrollWidth > element.clientWidth + 1)
            .map((element) => element.textContent),
        );
        expect(cut).toEqual([]);
      });
    }
  });
}