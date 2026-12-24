import { defineConfig } from "@playwright/test";
import { loadEnvFile, testDatabaseUrl } from "./src/db/settings";

loadEnvFile();
const port = 3100;

export default defineConfig({
  testDir: "tests/browser",
  globalSetup: "./tests/browser/global-setup.ts",
  use: {
    baseURL: `http://localhost:${port}`,
    // Uses the Chrome already on the computer, so there is no browser to download.
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx next build && npx next start --port ${port}`,
    port,
    timeout: 180_000,
    env: { DATABASE_URL: testDatabaseUrl() },
  },
});
