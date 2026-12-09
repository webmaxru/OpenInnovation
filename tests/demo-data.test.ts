import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  executeSealed,
  rollDemo,
  sealMessage,
  tourMessage,
  tourPersona,
  updateFixtures,
} from "../src/lib/demo";
import { DomainError, hash, isOpen, viewFor } from "../src/lib/domain";
import type { State } from "../src/lib/model";
import { SqliteStore } from "../src/lib/store";
import { fixture, NOW, submitted } from "./fixtures";

const refused = (status: number, message: string) => (error: unknown) =>
  error instanceof DomainError &&
  error.status === status &&
  error.message === message;
const registration = (state: State, eventId: string) => ({
  type: "registration.save" as const,
  eventId,
  version: 0,
  modes: ["participant" as const],
  invitations: true,
  venue: "Online",
  answers: {},
  confirm: true,
  consent: true,
  policyVersion: state.events.find((e) => e.id === eventId)?.version ?? 0,
});

test("the seal refuses demo activity and persona writes but keeps real work flowing", async () => {
  const store = new SqliteStore(":memory:", fixture());
  try {
    await updateFixtures(store, "add", new Date(NOW));
    const state = await store.read();
    const open = viewFor(state, null).events.find(
      (e) =>
        e.title.startsWith("Demo: ") && isOpen(e.windows.registration, NOW),
    );
    assert.ok(open);
    assert.throws(
      () =>
        executeSealed(
          structuredClone(state),
          "local-member",
          registration(state, open.id),
          "k1",
          NOW,
        ),
      refused(403, sealMessage),
    );
    for (const command of [
      {
        type: "event.archive" as const,
        eventId: open.id,
        version: open.version,
        reason: "Testing the demo seal.",
      },
      {
        type: "user.access" as const,
        userId: "oi-fixture-person-mira",
        active: false,
        reason: "Testing the demo seal.",
      },
    ])
      assert.throws(
        () =>
          executeSealed(
            structuredClone(state),
            "local-admin",
            command,
            "k2",
            NOW,
          ),
        refused(403, sealMessage),
      );
    const mira = "oi-fixture-person-mira";
    assert.throws(
      () =>
        executeSealed(
          structuredClone(state),
          mira,
          registration(state, "demo-event"),
          "k3",
          NOW,
        ),
      refused(403, tourMessage),
    );
    const real = structuredClone(state);
    executeSealed(
      real,
      "local-member",
      registration(real, "demo-event"),
      "k4",
      NOW,
    );
    assert.ok(
      real.registrations.some(
        (r) => r.eventId === "demo-event" && r.userId === "local-member",
      ),
    );
    assert.equal(tourPersona(state, mira).user.id, mira);
    assert.throws(
      () => tourPersona(state, "local-member"),
      (e) => e instanceof DomainError && e.status === 404,
    );
  } finally {
    store.close();
  }
});

test("tour personas see real records exactly as an anonymous visitor does", async () => {
  const base = fixture();
  submitted(base);
  const store = new SqliteStore(":memory:", base);
  try {
    await updateFixtures(store, "add", new Date(NOW));
    const state = await store.read();
    const ids = new Set(state.demoFixtureInstall?.ids);
    const real = (userId: string | null) =>
      Object.entries(viewFor(state, userId)).flatMap(([key, value]) =>
        Array.isArray(value)
          ? [
              [
                key,
                value.filter(
                  (r) =>
                    !JSON.stringify(r)
                      .split('"')
                      .some((t) => ids.has(t)),
                ),
              ],
            ]
          : [],
      );
    const anonymous = real(null);
    assert.ok(anonymous.some(([, rows]) => rows.length));
    for (const { userId } of state.demoFixtureInstall?.tour?.personas ?? [])
      assert.deepEqual(real(userId), anonymous, userId);
  } finally {
    store.close();
  }
});

test("the daily roll re-dates the demo, keeps tour sessions and every stop resolvable", async () => {
  const store = new SqliteStore(":memory:", fixture());
  try {
    const day1 = new Date("2027-03-01T08:00:00.000Z");
    const day2 = new Date("2027-03-02T00:00:01.000Z");
    await updateFixtures(store, "add", day1);
    const first = await store.read();
    assert.equal(await rollDemo(store, first, day1), first);
    const rolled = await rollDemo(store, first, day2);
    assert.equal(rolled.demoFixtureInstall?.installedOn, "2027-03-02");
    const shift = (s: State) =>
      s.events
        .filter((e) => e.id.startsWith("oi-fixture-event-"))
        .map((e) => Date.parse(e.windows.submission.closesAt));
    assert.deepEqual(
      shift(rolled).map((t, i) => t - shift(first)[i]),
      shift(first).map(() => 86_400_000),
    );
    const personas = (s: State) =>
      s.users
        .filter((u) => u.id.startsWith("oi-fixture-person-"))
        .map(({ id, sessionVersion, active }) => ({
          id,
          sessionVersion,
          active,
        }));
    assert.deepEqual(personas(rolled), personas(first));

    const anonymous = viewFor(rolled, null);
    assert.equal(anonymous.demo?.persona, null);
    assert.equal(anonymous.demo?.eventIds.length, 5);
    assert.ok(
      anonymous.events
        .filter((e) => anonymous.demo?.eventIds.includes(e.id))
        .every((e) => e.title.startsWith("Demo: ")),
    );
    assert.ok(
      anonymous.events
        .filter((e) => !anonymous.demo?.eventIds.includes(e.id))
        .every((e) => !e.title.startsWith("Demo: ")),
    );
    assert.equal(anonymous.demo?.personas.length, 4);
    for (const { userId } of anonymous.demo?.personas ?? []) {
      const view = viewFor(rolled, userId);
      const persona = view.demo?.persona;
      assert.equal(persona?.userId, userId);
      for (const { href } of persona?.steps ?? []) {
        const [, root, eventId, tab, projectId] = href.split("/");
        if (root === "dashboard") continue;
        assert.equal(root, "events", href);
        assert.ok(
          view.events.some((e) => e.id === eventId),
          href,
        );
        if (tab === "projects" && projectId)
          assert.ok(
            view.projects.some((p) => p.id === projectId),
            href,
          );
        const roles = rolled.roles
          .filter((r) => r.eventId === eventId && r.userId === userId)
          .map((r) => r.role as string);
        if (tab === "judging")
          assert.ok(
            roles.some((r) => ["judge", "chair", "publisher"].includes(r)),
            href,
          );
        if (tab === "manage")
          assert.ok(
            roles.some((r) => ["organizer", "chair", "publisher"].includes(r)),
            href,
          );
      }
    }

    await store.transact((s) => {
      const event = s.events.find((e) => e.id.startsWith("oi-fixture-event-"));
      assert.ok(event);
      event.summary = "Tampered by hand.";
    });
    const tampered = await store.read();
    const warn = console.warn;
    console.warn = () => undefined;
    try {
      const day3 = new Date("2027-03-03T00:00:01.000Z");
      assert.equal(await rollDemo(store, tampered, day3), tampered);
    } finally {
      console.warn = warn;
    }

    await store.transact((s) => {
      delete s.demoFixtureInstall;
    });
    const removed = await store.read();
    assert.equal(viewFor(removed, null).demo, null);
    assert.throws(() => tourPersona(removed, "oi-fixture-person-mira"));
  } finally {
    store.close();
  }
});

test("refresh moves all stages, teams and receipts across a year boundary", async () => {
  const store = new SqliteStore(":memory:");
  try {
    for (const now of [
      "2027-12-31T23:59:59.000Z",
      "2028-02-29T00:00:00.000Z",
    ]) {
      await updateFixtures(store, "add", new Date(now));
      const state = await store.read();
      const { events, publishedResults } = viewFor(state, null);
      assert.equal(events.length, 5);
      const upcoming = events.filter(
        (e) => now < e.windows.registration.opensAt,
      );
      const open = events.filter(
        (e) => isOpen(e.windows.registration, now) && e.status === "published",
      );
      const completed = events.filter(
        (e) => e.windows.judging.closesAt < now && e.status === "archived",
      );
      assert.deepEqual(
        [upcoming.length, open.length, completed.length],
        [2, 2, 1],
      );
      assert.ok(
        events.every(
          (e) =>
            e.challenges.length &&
            e.description.endsWith("\n\nthis is a demonstrational event."),
        ),
      );
      assert.equal(state.users.length, 7);
      assert.equal(state.projects.length, 3);
      assert.ok(
        upcoming.every(
          (e) => !state.registrations.some((r) => r.eventId === e.id),
        ),
      );
      assert.ok(
        state.projects.every(
          (p) =>
            p.members.length === 2 &&
            p.members.every((m) =>
              state.registrations.some(
                (r) =>
                  r.eventId === p.eventId &&
                  r.userId === m.userId &&
                  r.status === "confirmed",
              ),
            ),
        ),
      );
      assert.equal(state.snapshots.length, 2);
      for (const { hash: receipt, ...snapshot } of state.snapshots) {
        assert.equal(receipt, hash(snapshot));
        const event = events.find((e) => e.id === snapshot.eventId);
        assert.ok(
          event && isOpen(event.windows.submission, snapshot.submittedAt),
        );
        assert.ok(snapshot.submittedAt <= now);
        assert.ok(
          state.projects.some(
            (p) =>
              p.id === snapshot.projectId &&
              p.officialSnapshotId === snapshot.id,
          ),
        );
      }
      assert.equal(publishedResults.length, 1);
      assert.equal(publishedResults[0].eventId, completed[0].id);
      assert.equal(publishedResults[0].placements[0].title, "Crate Chorus");
    }
  } finally {
    store.close();
  }
});

test("CLI round trip preserves a populated SQLite store including unrelated receipts", async () => {
  const dir = mkdtempSync(join(tmpdir(), "oi-demo-"));
  const path = join(dir, "demo.sqlite");
  const run = (action: string, ...args: string[]) =>
    spawnSync(
      process.execPath,
      ["--import", "tsx", "test-data/cli.ts", action, ...args],
      {
        env: {
          ...process.env,
          NODE_ENV: "test",
          STATE_STORE: "sqlite",
          DATA_FILE: path,
        },
        encoding: "utf8",
        timeout: 30000,
      },
    );
  try {
    const absent = run("remove");
    assert.equal(absent.status, 0, absent.stderr);
    assert.ok(!existsSync(path));
    const other = fixture();
    submitted(other);
    const store = new SqliteStore(path, other);
    try {
      const wrongTarget = run("add", "--target=blob");
      assert.equal(wrongTarget.status, 1);
      assert.deepEqual(await store.read(), other);
      for (const action of ["add", "add", "remove", "remove"]) {
        const result = run(action);
        assert.equal(result.status, 0, result.stderr);
        const actual = await store.read();
        if (action === "add")
          assert.equal(actual.events.length, other.events.length + 5);
        else assert.deepEqual(actual, { ...other, revision: 3 });
      }
    } finally {
      store.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("add/remove roll back rather than delete linked activity or adopt an ID collision", async () => {
  const store = new SqliteStore(":memory:", fixture());
  try {
    await updateFixtures(store, "add");
    await store.transact((s) => {
      s.reactions.push({
        userId: "local-owner",
        targetId: s.projects[0].id,
        kind: "like",
      });
    });
    const linked = await store.read();
    for (const action of ["add", "remove"] as const) {
      await assert.rejects(
        updateFixtures(store, action),
        /other records reference/,
      );
      assert.deepEqual(await store.read(), linked);
    }
    await store.transact((s) => {
      s.reactions = [];
      const event = s.events.find(
        (e) => e.id === "oi-fixture-event-repair-bench",
      );
      assert.ok(event);
      event.description = "A hand-edited event description.";
    });
    const edited = await store.read();
    await assert.rejects(updateFixtures(store, "remove"), /demo has changed/);
    assert.deepEqual(await store.read(), edited);

    await store.transact((s) => {
      delete s.demoFixtureInstall;
    });
    const unmanaged = await store.read();
    await assert.rejects(updateFixtures(store, "add"), /already in use/);
    assert.deepEqual(await store.read(), unmanaged);
  } finally {
    store.close();
  }
});
