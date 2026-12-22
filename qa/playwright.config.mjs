import { defineConfig, devices } from "@playwright/test";
import site from "./site.config.mjs";

const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } };
const mobile = { ...devices["Pixel 7"] };
const iphone = { ...devices["iPhone 15"] };

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  snapshotPathTemplate: "{testDir}/../screenshots/{projectName}/{arg}{ext}",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: [["list"], ["html", { open: "never", outputFolder: process.env.REPORT_DIR || "report" }]],
  use: {
    baseURL: process.env.BASE_URL || site.liveUrl,
    serviceWorkers: "block",
    screenshot: "only-on-failure",
    trace: "off",
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled" } },
  projects: [
    { name: "desktop", testMatch: "site.spec.mjs", use: desktop },
    { name: "iphone", testMatch: "site.spec.mjs", use: iphone },
    { name: "desktop-visual", testMatch: "visual.spec.mjs", use: desktop },
    { name: "mobile-visual", testMatch: "visual.spec.mjs", use: mobile },
  ],
});
