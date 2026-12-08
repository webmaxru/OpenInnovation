import assert from "node:assert/strict";
import test from "node:test";
import { postgresConfig } from "../src/lib/postgres-store";
import { decodeState } from "../src/lib/state-codec";
import { storageBackend } from "../src/lib/store";

test("PostgreSQL requires verified TLS outside local development and disallows URL overrides", () => {
  const url = "postgresql://test:test@localhost:5432/fixture";
  assert.equal(postgresConfig({ POSTGRES_URL: url }).ssl, false);
  assert.deepEqual(
    postgresConfig({ POSTGRES_URL: url, NODE_ENV: "production" }).ssl,
    { rejectUnauthorized: true, ca: undefined },
  );
  assert.deepEqual(
    postgresConfig({
      POSTGRES_URL: url.replace("localhost", "db.example.com"),
    }).ssl,
    { rejectUnauthorized: true, ca: undefined },
  );
  for (const bad of [
    `${url}?sslmode=disable`,
    "https://example.com/db",
    `${url}#x`,
  ]) {
    assert.throws(() => postgresConfig({ POSTGRES_URL: bad }));
  }
});

test("backend selection preserves the Blob pilot and never silently falls back from PostgreSQL", () => {
  assert.equal(
    storageBackend({ AZURE_STORAGE_BLOB_ENDPOINT: "https://example.test/" }),
    "blob",
  );
  assert.equal(
    storageBackend({ STATE_STORE: "postgres", POSTGRES_URL: "configured" }),
    "postgres",
  );
  assert.throws(() => storageBackend({ STATE_STORE: "postgre" }));
  assert.throws(() => storageBackend({ POSTGRES_URL: "configured" }));
});

test("incomplete or foreign snapshots are rejected before migration", () => {
  for (const value of [
    null,
    { schemaVersion: 1, revision: 0, events: [], operations: [] },
    { schemaVersion: 2 },
  ]) {
    assert.throws(() => decodeState(JSON.stringify(value)));
  }
});
