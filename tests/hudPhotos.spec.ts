import { expect, test } from "@playwright/test";
import { kstDateKey } from "../src/lib/server/cardPhotos";
import {
  HUD_LEVELS,
  HUD_MAX_PHOTOS,
  runHudPhotoMaintenance,
} from "../src/lib/server/hudPhotos";
import type { DataStore } from "../src/lib/server/store/types";
import type { HudPhoto } from "../src/lib/types";
import { openApp, VIEWPORTS } from "./helpers";

function fakeStore() {
  let photos: HudPhoto[] = [];
  const store: Pick<DataStore, "listHudPhotos" | "addHudPhoto" | "deleteHudPhotos"> = {
    listHudPhotos: async () => [...photos],
    addHudPhoto: async (photo) => {
      photos.push(photo);
    },
    deleteHudPhotos: async (ids) => {
      photos = photos.filter((photo) => !ids.includes(photo.id));
    },
  };
  return { store, all: () => photos };
}

let counter = 0;
const search = async () =>
  Array.from({ length: 30 }, () => {
    counter += 1;
    return {
      sourceId: `hud-${counter}`,
      url: `https://images.unsplash.com/photo-hud-${counter}`,
      avgColor: "#aabbcc",
      alt: "test",
      photographerName: "Tester",
      photographerUrl: "https://unsplash.com/@tester",
      providerUrl: "https://unsplash.com",
      downloadLocation: "https://api.unsplash.com/photos/x/download",
    };
  });

const day = (offset: number) => new Date(Date.UTC(2026, 11, 14, 6, 0, 0) + offset * 24 * 60 * 60 * 1000);

test.describe("level card photo maintenance (pure logic)", () => {
  test("first run makes one photo per level, then one new photo per day", async () => {
    const { store, all } = fakeStore();
    await runHudPhotoMaintenance({ store, search, now: day(0) });
    expect(all()).toHaveLength(HUD_LEVELS);
    expect([...new Set(all().map((photo) => photo.level))].sort((a, b) => a - b)).toEqual(
      Array.from({ length: HUD_LEVELS }, (_, i) => i + 1),
    );

    // Same day: nothing new.
    await runHudPhotoMaintenance({ store, search, now: day(0) });
    expect(all()).toHaveLength(HUD_LEVELS);

    await runHudPhotoMaintenance({ store, search, now: day(1) });
    expect(all()).toHaveLength(HUD_LEVELS + 1);
    expect(all().filter((photo) => kstDateKey(new Date(photo.createdAt)) === kstDateKey(day(1)))).toHaveLength(1);
  });

  test("never keeps more than 30 photos or photos older than 30 days", async () => {
    const { store, all } = fakeStore();
    for (let offset = 0; offset <= 45; offset += 1) {
      await runHudPhotoMaintenance({ store, search, now: day(offset) });
      expect(all().length).toBeLessThanOrEqual(HUD_MAX_PHOTOS);
    }
    const oldest = Math.min(...all().map((photo) => new Date(photo.createdAt).getTime()));
    expect(day(45).getTime() - oldest).toBeLessThanOrEqual(30 * 24 * 60 * 60 * 1000);
    expect(all()).toHaveLength(HUD_MAX_PHOTOS);
  });

  test("a failed day is skipped and tried again the next day", async () => {
    const { store, all } = fakeStore();
    await runHudPhotoMaintenance({ store, search, now: day(0) });
    const before = all().length;
    const failed = await runHudPhotoMaintenance({ store, search: async () => "error", now: day(1) });
    expect(failed.skipped.length).toBeGreaterThan(0);
    expect(all()).toHaveLength(before);
    await runHudPhotoMaintenance({ store, search, now: day(2) });
    expect(all()).toHaveLength(before + 1);
  });

  test("seeding mode only fills missing levels", async () => {
    const { store, all } = fakeStore();
    await runHudPhotoMaintenance({ store, search, now: day(0), topUpOnly: true });
    expect(all()).toHaveLength(HUD_LEVELS);
    await runHudPhotoMaintenance({ store, search, now: day(3), topUpOnly: true });
    expect(all()).toHaveLength(HUD_LEVELS);
  });
});

test.describe("level card photo UI", () => {
  test("API is empty without keys; tapping the photo steps back through older photos at full opacity", async ({ page, request }) => {
    expect(await (await request.get("/api/hud-photos")).json()).toEqual({ photos: [] });

    const svg = (color: string) =>
      `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="${color}"/></svg>`)}`;
    const photos = ["new", "middle", "old"].map((name, i) => ({
      id: `p-${name}`,
      level: i + 1,
      url: svg(["#ff8080", "#80ff80", "#8080ff"][i]),
      avgColor: "#ccc",
      alt: name,
      photographerName: `Tester ${name}`,
      photographerUrl: "https://unsplash.com/@tester",
      providerUrl: "https://unsplash.com",
      createdAt: new Date(Date.now() - i * 86_400_000).toISOString(),
    }));
    await page.setViewportSize(VIEWPORTS.portrait);
    await page.route("**/api/hud-photos", (route) => route.fulfill({ json: { photos } }));
    await openApp(page);

    const current = () => page.getByTestId("hud-photo");
    await expect(current()).toHaveAttribute("data-photo-id", "p-new");
    await expect.poll(async () => Number(await current().evaluate((el) => getComputedStyle(el).opacity))).toBe(1);

    await page.getByTestId("hud-photo-next").click();
    await expect(current()).toHaveAttribute("data-photo-id", "p-middle");
    await page.getByTestId("hud-photo-next").click();
    await expect(current()).toHaveAttribute("data-photo-id", "p-old");
    // Wraps around to the newest photo again.
    await page.getByTestId("hud-photo-next").click();
    await expect(current()).toHaveAttribute("data-photo-id", "p-new");
    // The tap must not open the level rewards sheet.
    await expect(page.getByTestId("levels-modal")).toHaveCount(0);
  });
});
