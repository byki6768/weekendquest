import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);

/** E2E runs against the production build (`npm run build` first) with no API keys, i.e. in demo / mock mode. */
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    serviceWorkers: "block",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // A fresh build with every external key blanked: tests must pass in pure demo mode (file store, demo Google).
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      WQ_DATA_DIR: ".data-e2e",
      WQ_RATE_LIMIT_SCALE: "50",
      SESSION_SECRET: "e2e-session-secret-not-for-production",
      CRON_SECRET: "e2e-cron-secret",
      NEXT_PUBLIC_FIREBASE_API_KEY: "",
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "",
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: "",
      NEXT_PUBLIC_FIREBASE_APP_ID: "",
      FIREBASE_PROJECT_ID: "",
      FIREBASE_CLIENT_EMAIL: "",
      FIREBASE_PRIVATE_KEY: "",
      FIREBASE_SERVICE_ACCOUNT_JSON: "",
      GEMINI_API_KEY: "",
      UNSPLASH_ACCESS_KEY: "",
      PEXELS_API_KEY: "",
    },
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
