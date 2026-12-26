import { defineConfig, devices } from "@playwright/test";

// Playwright only auto-loads .env, but the backend URL lives in .env.local —
// load it so Node-side test code (page.request, helpers) sees the same
// NEXT_PUBLIC_API_BASE_URL the app itself uses.
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local", quiet: true });

// Local-first e2e setup (see .scratch/playwright-e2e/issues/):
// Chromium only; the Next dev server is started via webServer and hits the
// same backend as local dev through NEXT_PUBLIC_API_BASE_URL.
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  // Serialized: parallel workers hammer /menu/today + /settings and trip the
  // backend's rate limiter (429s).
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    // 3210, not 3100: port 3100 is squatted by an unrelated local tool
    // (paperclip daemon) that respawns when killed, and reuseExistingServer
    // would silently run the suite against the wrong app.
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3210",
    // Local ddev backend uses a self-signed cert.
    ignoreHTTPSErrors: true,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "pnpm dev --port 3210",
    url: "http://localhost:3210",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      // Inherit the surrounding environment (incl. NEXT_PUBLIC_API_BASE_URL
      // and Clerk keys) so the app under test is configured like local dev.
      ...process.env,
    } as { [key: string]: string },
  },
});
