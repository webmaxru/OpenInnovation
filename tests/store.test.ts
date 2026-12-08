import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { execute } from "../src/lib/domain";
import { SqliteStore } from "../src/lib/store";
import { fixture, NOW } from "./fixtures";

test("durable transactions survive reopening and roll back failed changes", async () => {
  const dir = await mkdtemp(join(tmpdir(), "oi-storage-test-"));
  const path = join(dir, "state.sqlite");
  const first = new SqliteStore(path, fixture());
  await first.transact((s) => {
    s.users[0].name = "Persisted organizer";
  });
  await assert.rejects(
    first.transact((s) => {
      s.users[0].name = "Must not persist";
      throw new Error("Rollback");
    }),
  );
  first.close();
  const second = new SqliteStore(path);
  assert.equal((await second.read()).users[0].name, "Persisted organizer");
  second.close();
  await rm(path);
  await rm(join(dir, "state.sqlite-wal"), { force: true });
  await rm(join(dir, "state.sqlite-shm"), { force: true });
  await rm(dir, { recursive: true });
});
test("concurrent last-place registration commits do not overbook", async () => {
  const seed = fixture();
  seed.events[0].capacity = 1;
  const db = new SqliteStore(":memory:", seed);
  await Promise.all(
    ["local-owner", "local-member"].map((user) =>
      db.transact((s) =>
        execute(
          s,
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
  const state = await db.read();
  assert.equal(
    state.registrations.filter((r) => r.status === "confirmed").length,
    1,
  );
  assert.equal(
    state.registrations.filter((r) => r.status === "waitlisted").length,
    1,
  );
  db.close();
});
test("duplicate concurrent operations write one logical receipt and audit event", async () => {
  const db = new SqliteStore(":memory:", fixture());
  const key = randomUUID();
  const results = await Promise.all(
    Array.from({ length: 6 }, () =>
      db.transact((s) =>
        execute(
          s,
          "local-owner",
          {
            type: "profile.save",
            name: "Same update",
            skills: "",
            interests: "",
            bio: "",
            directory: true,
          },
          key,
          NOW,
        ),
      ),
    ),
  );
  assert.equal(new Set(results.map((r) => r.id)).size, 1);
  const state = await db.read();
  assert.equal(state.operations.length, 1);
  assert.equal(state.audit.length, 1);
  db.close();
});
