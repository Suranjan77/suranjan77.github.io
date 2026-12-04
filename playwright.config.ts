import { defineConfig, devices } from "@playwright/test";

/**
 * Site smoke tests against the static export in out/:
 *
 *   npm run build && npm run e2e
 *
 * Set CHROMIUM_PATH to use a system Chromium instead of Playwright's own.
 * The classroom quiz has its own suite (playwright.play.config.ts).
 */
const executablePath = process.env.CHROMIUM_PATH;
const launchOptions = executablePath ? { launchOptions: { executablePath } } : {};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], ...launchOptions } }],
  webServer: {
    command: "npm run serve:static",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
