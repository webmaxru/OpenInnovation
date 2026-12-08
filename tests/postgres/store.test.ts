import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { execute } from "../../src/lib/domain";
import {
  createPostgresPool,
  importPostgresSnapshot,
  PostgresStore,
} from "../../src/lib/postgres-store";
import { fixture, NOW, reviewed } from "../fixtures";
import { testDatabase } from "./database";

const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");

test("migration CLI preserves evidence and sessions, verifies import, and refuses overwrites", async () => {
  await testDatabase(async (pool, url) => {
    const state = fixture();
    reviewed(state);
    const text = JSON.stringify(state);
    const dir = await mkdtemp(join(tmpdir(), "oi-pg-import-"));
    const path = join(dir, "snapshot.json");
    try {
      await writeFile(path, text);
      const run = (checksum: string) =>
        spawnSync(
          process.execPath,
          ["--import", "tsx", "scripts/migrate-postgres.ts", path, checksum],
          {
            env: { ...process.env, POSTGRES_URL: url },
            encoding: "utf8",
            timeout: 30000,
          },
        );
      assert.equal(run("0".repeat(64)).status, 1);
      const imported = run(digest(text));
      assert.equal(imported.status, 0, imported.stderr);
      assert.equal(JSON.parse(imported.stdout).verified, true);
      assert.equal(run(digest(text)).status, 1);
      const stored = await pool.query<{ data: string }>(
        "SELECT data FROM public.oi_state WHERE id = 1",
      );
      assert.equal(stored.rows[0].data, text);
      const reopened = createPostgresPool({ POSTGRES_URL: url });
      try {
        assert.deepEqual(await new PostgresStore(reopened).read(), state);
      } finally {
        await reopened.end();
      }
    } finally {
      await rm(path, { force: true });
      await rm(dir, { recursive: true });
    }
  });
});

test("PostgreSQL transactions roll back and serialize capacity and retry receipts across connections", async () => {
  await testDatabase(async (pool, url) => {
    const seed = fixture();
    seed.events[0].capacity = 1;
    const text = JSON.stringify(seed);
    const first = new PostgresStore(pool);
    await assert.rejects(first.read(), { status: 503 });
    await importPostgresSnapshot(pool, text, digest(text));
    await assert.rejects(
      first.transact((state) => {
        state.users[0].name = "Must not persist";
        throw new Error("Intentional rollback");
      }),
    );
    assert.deepEqual(await first.read(), seed);
    const otherPool = createPostgresPool({ POSTGRES_URL: url });
    try {
      const other = new PostgresStore(otherPool);
      await Promise.all(
        ["local-owner", "local-member"].map((user, i) =>
          (i ? other : first).transact((state) =>
            execute(
              state,
              user,
              {
                type: "registration.save",
                eventId: "demo-event",
                version: 0,
                modes: ["participant"],
                invitations: true,
                venue: "Online",
                answers: {},
                confirm: true,
                consent: true,
                policyVersion: 1,
              },
              randomUUID(),
              NOW,
            ),
          ),
        ),
      );
      let state = await other.read();
      assert.equal(
        state.registrations.filter((r) => r.status === "confirmed").length,
        1,
      );
      assert.equal(
        state.registrations.filter((r) => r.status === "waitlisted").length,
        1,
      );
      const key = randomUUID();
      const before = state.operations.length;
      const results = await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          (i % 2 ? other : first).transact((latest) =>
            execute(
              latest,
              "local-owner",
              {
                type: "profile.save",
                name: "One operation",
                skills: "",
                interests: "",
                bio: "",
                directory: false,
              },
              key,
              NOW,
            ),
          ),
        ),
      );
      state = await first.read();
      assert.equal(state.operations.length, before + 1);
      assert.equal(new Set(results.map((r) => r.id)).size, 1);
      assert.equal(state.revision, 10);
    } finally {
      await otherPool.end();
    }
  });
});

test("migration rejects incompatible snapshots and concurrent imports cannot replace each other", async () => {
  await testDatabase(async (pool) => {
    const broken = '{"schemaVersion":2}';
    await assert.rejects(importPostgresSnapshot(pool, broken, digest(broken)));
    const text = JSON.stringify(fixture());
    const results = await Promise.allSettled([
      importPostgresSnapshot(pool, text, digest(text)),
      importPostgresSnapshot(pool, text, digest(text)),
    ]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(results.filter((r) => r.status === "rejected").length, 1);
    assert.deepEqual(await new PostgresStore(pool).read(), JSON.parse(text));
  });
});

test("row lock contention is bounded and does not acknowledge a failed mutation", async () => {
  await testDatabase(async (pool) => {
    const text = JSON.stringify(fixture());
    await importPostgresSnapshot(pool, text, digest(text));
    const blocker = await pool.connect();
    try {
      await blocker.query("BEGIN");
      await blocker.query(
        "SELECT id FROM public.oi_state WHERE id = 1 FOR UPDATE",
      );
      const started = Date.now();
      await assert.rejects(
        new PostgresStore(pool).transact((state) => {
          state.users[0].name = "Never acknowledged";
        }),
        { code: "55P03" },
      );
      assert.ok(Date.now() - started < 15000);
      await blocker.query("ROLLBACK");
      assert.deepEqual(await new PostgresStore(pool).read(), JSON.parse(text));
    } finally {
      blocker.release(true);
    }
  });
});
