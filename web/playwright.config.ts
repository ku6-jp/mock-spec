import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  globalSetup: "./tests/setup.ts",
  fullyParallel: true,
  timeout: 15_000,
  expect: { timeout: 3_000 },
  use: { browserName: "chromium", viewport: { width: 1280, height: 800 }, actionTimeout: 3_000 },
});
