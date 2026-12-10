import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvConfig } from "@next/env";
import { updateFixtures } from "../src/lib/demo";
import { ensure } from "../src/lib/domain";
import { storageBackend, store } from "../src/lib/store";

async function main() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
  const [action, target = "--target=sqlite", ...extra] = process.argv.slice(2);
  ensure(
    (action === "add" || action === "remove") && !extra.length,
    "Usage: npm run demo:add or npm run demo:remove [-- --target=sqlite|blob|postgres]",
  );
  const backend = storageBackend();
  ensure(
    target === `--target=${backend}`,
    `The configured store is ${backend}. To modify it explicitly, pass --target=${backend}.`,
  );
  const destination =
    backend === "sqlite" && process.env.DATA_FILE !== ":memory:"
      ? resolve(process.env.DATA_FILE ?? ".data/platform.sqlite")
      : backend === "sqlite"
        ? ":memory:"
        : backend;
  if (backend === "sqlite" && action === "remove" && !existsSync(destination)) {
    console.log(`No demo data installed. Target: ${destination}`);
    return;
  }
  console.log(
    `${await updateFixtures(store(), action)} Target: ${destination}`,
  );
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Demo data operation failed.",
  );
  process.exitCode = 1;
});
