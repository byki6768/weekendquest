import { expect, test } from "@playwright/test";
import {
  CARD_IDS,
  INITIAL_PHOTOS_PER_CARD,
  kstDateKey,
  runCardPhotoMaintenance,
  seasonFor,
} from "../src/lib/server/cardPhotos";
import type { DataStore } from "../src/lib/server/store/types";
import type { CardPhoto } from "../src/lib/types";
import { openApp, VIEWPORTS } from "./helpers";

/** Tiny in-memory stand-in for the three photo methods of the real stores. */
function fakeStore() {
  let photos: CardPhoto[] = [];
  const store: Pick<DataStore, "listCardPhotos" | "addCardPhoto" | "deleteCardPhotosBefore"> = {
    listCardPhotos: async () => [...photos],
    addCardPhoto: async (photo) => {
      photos.push(photo);
    },
    deleteCardPhotosBefore: async (cutoff) => {
      const before = photos.length;
      photos = photos.filter((photo) => photo.createdAt >= cutoff);
      return before - photos.length;
    },
  };
  return { store, all: () => photos };
}

let counter = 0;
/** Always returns 30 fresh candidates, like a real search would. */
const search = async () =>
  Array.from({ length: 30 }, () => {
    counter += 1;
    return {
      sourceId: `src-${counter}`,
      url: `https://images.unsplash.com/photo-${counter}`,
      avgColor: "#aabbcc",
      alt: "test",
      photographerName: "Tester",
      photographerUrl: "https://unsplash.com/@tester",
      providerUrl: "https://unsplash.com",
      downloadLocation: "https://api.unsplash.com/photos/x/download",
    };
  });

const day = (offset: number) => new Date(Date.UTC(2026, 11, 14, 6, 0, 0) + offset * 24 * 60 * 60 * 1000);

test.describe("card photo maintenance (pure logic)", () => {
  test("seeds 5 photos per card, then adds exactly one per card per day", async () => {
    const { store, all } = fakeStore();
    const first = await runCardPhotoMaintenance({ store, search, now: day(0) });
    expect(Object.keys(first.added)).toHaveLength(CARD_IDS.length);
    expect(all()).toHaveLength(CARD_IDS.length * INITIAL_PHOTOS_PER_CARD);

    // The same day again changes nothing.
    await runCardPhotoMaintenance({ store, search, now: day(0) });
    expect(all()).toHaveLength(CARD_IDS.length * INITIAL_PHOTOS_PER_CARD);

    // Next day: one new photo for every card.
    await runCardPhotoMaintenance({ store, search, now: day(1) });
    expect(all()).toHaveLength(CARD_IDS.length * (INITIAL_PHOTOS_PER_CARD + 1));
    for (const id of CARD_IDS) expect(all().filter((photo) => photo.cardId === id)).toHaveLength(INITIAL_PHOTOS_PER_CARD + 1);
  });

  test("photos older than 30 days are removed in order", async () => {
    const { store, all } = fakeStore();
    for (let offset = 0; offset <= 31; offset += 1) await runCardPhotoMaintenance({ store, search, now: day(offset) });
    const oldest = Math.min(...all().map((photo) => new Date(photo.createdAt).getTime()));
    expect(day(31).getTime() - oldest).toBeLessThanOrEqual(30 * 24 * 60 * 60 * 1000);
    // 5 first-day photos are gone after day 31, so each card holds the 30 photos of days 1..30 plus day 31.
    for (const id of CARD_IDS) {
      const count = all().filter((photo) => photo.cardId === id).length;
      expect(count).toBeGreaterThanOrEqual(30);
      expect(count).toBeLessThanOrEqual(32);
    }
  });

  test("a failed card or day is skipped and retried the next day", async () => {
    const { store, all } = fakeStore();
    let broken = true;
    const flaky = async (query: string) => (broken && query.length > 0 ? ("error" as const) : search());
    const failed = await runCardPhotoMaintenance({ store, search: flaky, now: day(0) });
    expect(Object.keys(failed.skipped)).toHaveLength(CARD_IDS.length);
    expect(all()).toHaveLength(0);

    broken = false;
    const retried = await runCardPhotoMaintenance({ store, search: flaky, now: day(1) });
    expect(Object.keys(retried.skipped)).toHaveLength(0);
    expect(all()).toHaveLength(CARD_IDS.length * INITIAL_PHOTOS_PER_CARD);
  });

  test("one failing card does not block the others", async () => {
    const { store, all } = fakeStore();
    let calls = 0;
    const partly = async () => {
      calls += 1;
      return calls <= 1 ? ("error" as const) : search(); // only the first card's search fails
    };
    const result = await runCardPhotoMaintenance({ store, search: partly, now: day(0) });
    expect(Object.keys(result.skipped)).toEqual([CARD_IDS[0]]);
    expect(all().filter((photo) => photo.cardId === CARD_IDS[0])).toHaveLength(0);
    expect(all().filter((photo) => photo.cardId === CARD_IDS[1])).toHaveLength(INITIAL_PHOTOS_PER_CARD);
  });

  test("seeding mode never deletes and never adds the daily photo", async () => {
    const { store, all } = fakeStore();
    await runCardPhotoMaintenance({ store, search, now: day(0), topUpOnly: true });
    expect(all()).toHaveLength(CARD_IDS.length * INITIAL_PHOTOS_PER_CARD);
    await runCardPhotoMaintenance({ store, search, now: day(5), topUpOnly: true });
    expect(all()).toHaveLength(CARD_IDS.length * INITIAL_PHOTOS_PER_CARD);
  });

  test("season and Korean day helpers", () => {
    expect(seasonFor(new Date("2026-04-10T00:00:00Z"))).toBe("spring");
    expect(seasonFor(new Date("2026-07-10T00:00:00Z"))).toBe("summer");
    expect(seasonFor(new Date("2026-10-10T00:00:00Z"))).toBe("autumn");
    expect(seasonFor(new Date("2026-12-10T00:00:00Z"))).toBe("winter");
    // 20:00 UTC is already the next calendar day in Korea.
    expect(kstDateKey(new Date("2026-12-13T20:00:00Z"))).toBe("2026-12-14");
  });
});

test.describe("card photo API and lobby", () => {
  test("the API returns an empty pool without keys and the lobby still works", async ({ request }) => {
    const response = await request.get("/api/card-photos");
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ photos: {} });
    expect((await request.get("/api/cron/card-photos")).status()).toBe(401);
    const cron = await request.get("/api/cron/card-photos", { headers: { Authorization: "Bearer e2e-cron-secret" } });
    expect((await cron.json()).skipped).toBeTruthy();
  });

  test.describe("with photos", () => {
    test.use({ viewport: VIEWPORTS.portrait });

    test("cards show a 75-85% photo behind the gradient", async ({ page }) => {
      const svg = (color: string) =>
        `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="${color}"/></svg>`)}`;
      const photos = Object.fromEntries(
        CARD_IDS.map((id) => [
          id,
          [1, 2, 3].map((n) => ({
            id: `${id}-${n}`,
            url: svg(n === 1 ? "#ff8080" : n === 2 ? "#80ff80" : "#8080ff"),
            avgColor: "#ccc",
            alt: "x",
            photographerName: "Tester",
            photographerUrl: "https://unsplash.com/@tester",
            providerUrl: "https://unsplash.com",
            createdAt: new Date().toISOString(),
          })),
        ]),
      );
      await page.route("**/api/card-photos", (route) => route.fulfill({ json: { photos } }));
      await openApp(page);
      const layer = page.getByTestId("card-photo-aiChoice");
      await expect(layer).toBeVisible();
      const opacity = Number(await layer.locator("img").first().getAttribute("data-opacity"));
      expect(opacity).toBeGreaterThanOrEqual(0.75);
      expect(opacity).toBeLessThanOrEqual(0.85);
      // Every one of the seven cards got its own photo layer.
      for (const id of CARD_IDS) await expect(page.getByTestId(`card-photo-${id}`)).toHaveCount(1);
    });
  });
});
