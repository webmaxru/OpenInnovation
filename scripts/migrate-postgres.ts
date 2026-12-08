import { open } from "node:fs/promises";
import { resolve } from "node:path";
import { DomainError, ensure } from "../src/lib/domain";
import {
  createPostgresPool,
  importPostgresSnapshot,
  PostgresStore,
} from "../src/lib/postgres-store";
import { encodeState, stateSizeLimit } from "../src/lib/state-codec";

async function main() {
  const [path, checksum, ...extra] = process.argv.slice(2);
  ensure(
    path && checksum && extra.length === 0,
    "Usage: npm run migrate:postgres -- <snapshot.json> <expected-sha256>. Set POSTGRES_URL securely first.",
  );
  const file = await open(resolve(path), "r");
  let text: string;
  try {
    const stat = await file.stat();
    ensure(
      stat.isFile() && stat.size <= stateSizeLimit,
      "Snapshot must be a regular file within the 16 MiB pilot limit.",
    );
    const buffer = Buffer.alloc(stateSizeLimit + 1);
    let size = 0;
    while (size < buffer.length) {
      const { bytesRead } = await file.read(
        buffer,
        size,
        buffer.length - size,
        null,
      );
      if (!bytesRead) break;
      size += bytesRead;
    }
    ensure(size <= stateSizeLimit, "Snapshot exceeds the 16 MiB pilot limit.");
    text = buffer.subarray(0, size).toString("utf8");
  } finally {
    await file.close();
  }
  const pool = createPostgresPool();
  try {
    const result = await importPostgresSnapshot(pool, text, checksum);
    const restored = await new PostgresStore(pool).read();
    ensure(
      encodeState(restored) === encodeState(JSON.parse(text)),
      "Post-import verification failed. Do not switch production storage.",
      503,
    );
    console.log(JSON.stringify({ imported: true, verified: true, ...result }));
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof DomainError
      ? error.message
      : "Migration failed. Check database connectivity, TLS, permissions and snapshot validity. No cutover was performed.",
  );
  process.exitCode = 1;
});
