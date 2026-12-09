import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Workers inherit this, so specs can reach the server's store (demo CLI).
process.env.OI_E2E_RUN ??= `${process.pid}-${Date.now()}`;
const run = process.env.OI_E2E_RUN;
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      STATE_STORE: process.env.E2E_POSTGRES_URL ? "postgres" : "sqlite",
      POSTGRES_URL: process.env.E2E_POSTGRES_URL ?? "",
      AZURE_STORAGE_BLOB_ENDPOINT: "",
      DEV_AUTH: "1",
      APP_ORIGIN: "http://localhost:3100",
      SESSION_SECRET:
        "local-e2e-only-not-a-production-secret-64-characters-long-test-value",
      DATA_FILE: join(tmpdir(), `oi-e2e-${run}.sqlite`),
      MEDIA_DIR: join(tmpdir(), `oi-e2e-media-${run}`),
    },
  },
});
