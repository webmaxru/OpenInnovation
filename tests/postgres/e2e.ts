import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { importPostgresSnapshot } from "../../src/lib/postgres-store";
import { localSeed } from "../../src/lib/seed";
import { testDatabase } from "./database";

testDatabase(async (pool, url) => {
  const text = JSON.stringify(localSeed());
  await importPostgresSnapshot(
    pool,
    text,
    createHash("sha256").update(text).digest("hex"),
  );
  const result = spawnSync(
    process.execPath,
    ["node_modules/@playwright/test/cli.js", "test"],
    {
      env: { ...process.env, E2E_POSTGRES_URL: url },
      stdio: "inherit",
      timeout: 12 * 60 * 1000,
    },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}).catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "PostgreSQL E2E failed.",
  );
  process.exitCode = 1;
});
