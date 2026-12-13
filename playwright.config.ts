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
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { WQ_DATA_DIR: ".data-e2e", WQ_RATE_LIMIT_SCALE: "50", SESSION_SECRET: "e2e-session-secret-not-for-production" },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
