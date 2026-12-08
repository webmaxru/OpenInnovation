import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { createPostgresPool } from "../../src/lib/postgres-store";

export async function testDatabase<T>(
  run: (pool: Pool, url: string) => Promise<T>,
) {
  assert.ok(
    process.env.TEST_POSTGRES_URL,
    "TEST_POSTGRES_URL must point to a local disposable PostgreSQL server with CREATEDB permission.",
  );
  const url = new URL(process.env.TEST_POSTGRES_URL);
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
  assert.notEqual(process.env.NODE_ENV, "production");
  const admin = createPostgresPool({ POSTGRES_URL: url.href });
  const name = `oi_test_${randomUUID().replaceAll("-", "")}`;
  let created = false;
  try {
    await admin.query(`CREATE DATABASE "${name}"`);
    created = true;
    url.pathname = `/${name}`;
    const pool = createPostgresPool({ POSTGRES_URL: url.href });
    try {
      return await run(pool, url.href);
    } finally {
      await pool.end();
    }
  } finally {
    try {
      if (created) await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
    } finally {
      await admin.end();
    }
  }
}
