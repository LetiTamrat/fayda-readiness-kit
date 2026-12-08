import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the production build (with its Content Security Policy) at the two
// widths CLAUDE.md asks for. Locally they use the installed Google Chrome; CI installs Chromium.
const chrome = process.env.CI ? {} : { channel: "chrome" };

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "list" : [["list"]],
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  projects: [
    {
      name: "phone-390",
      use: { ...devices["Desktop Chrome"], ...chrome, viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    { name: "desktop-1280", use: { ...devices["Desktop Chrome"], ...chrome, viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: "npm run build && npm run preview",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
