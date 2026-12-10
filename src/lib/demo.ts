import { buildFixtures } from "../../test-data/fixtures";
import type { Command } from "./commands";
import { ensure, execute, hash } from "./domain";
import { type DemoInstall, emptyState, type State } from "./model";
import type { StateStore } from "./store";

// The demo is a sealed package: fictional records, an install manifest that
// lists their IDs and a digest of their exact content, plus a guided tour.
// Operators add or remove it with `npm run demo:*`; the app only re-dates an
// installed package and never lets anyone else change it.
type Collection = {
  [K in keyof State]-?: State[K] extends unknown[] ? K : never;
}[keyof State];
const empty = emptyState();
const collections = (Object.keys(empty) as (keyof State)[]).filter(
  (key): key is Collection => Array.isArray(empty[key]),
);
function rows<K extends Collection>(state: State, key: K): State[K][number][] {
  return state[key];
}

// Some records have no eventId (memberships, reactions, operation receipts,
// etc.). Match whole IDs, including nested references, never names or prefixes.
function references(value: unknown, ids: Set<string>): boolean {
  if (typeof value === "string") return ids.has(value);
  return (
    !!value &&
    typeof value === "object" &&
    Object.values(value).some((child) => references(child, ids))
  );
}
function digest(state: State) {
  return hash(collections.map((key) => state[key]));
}
function demoRecords(state: State, install: DemoInstall) {
  const ids = new Set(install.ids);
  const found = emptyState();
  for (const key of collections)
    for (const record of rows(state, key))
      if (references(record, ids)) rows(found, key).push(record);
  return found;
}
const utcDay = (now: Date) => now.toISOString().slice(0, 10);

export const sealMessage =
  "Demo events are read-only. Take the tour to explore them from the inside.";
export const tourMessage =
  "The demo tour is read-only. Exit the tour and sign in with your own account to take part.";

// Every write path checks the seal before committing. Real accounts therefore
// cannot register for, comment on or edit demo records, which keeps refresh and
// removal from ever having to delete someone's activity.
export function assertDemoIntact(state: State) {
  const install = state.demoFixtureInstall;
  if (install)
    ensure(
      digest(demoRecords(state, install)) === install.digest,
      sealMessage,
      403,
    );
}
export function isDemoAccount(state: State, userId: string) {
  return !!state.demoFixtureInstall?.ids.includes(userId);
}
export function executeSealed(
  state: State,
  userId: string,
  command: Command,
  key: string,
  now?: string,
) {
  ensure(!isDemoAccount(state, userId), tourMessage, 403);
  const result = execute(state, userId, command, key, now);
  assertDemoIntact(state);
  return result;
}
export function tourPersona(state: State, userId: string) {
  const install = state.demoFixtureInstall;
  const persona = install?.tour?.personas.find((p) => p.userId === userId);
  const user = state.users.find((u) => u.id === userId);
  ensure(
    persona &&
      install?.ids.includes(userId) &&
      user?.active &&
      !user.admin &&
      user.sessionVersion === 1,
    "This tour persona is not available. Reload the tour page.",
    404,
  );
  return { user, persona };
}

// Called only inside a store transaction: a mismatch rolls the entire edit back.
function uninstall(state: State) {
  const install = state.demoFixtureInstall;
  if (!install) return false;
  const ids = new Set(install.ids);
  const removed = emptyState();
  for (const key of collections) {
    const source = rows(state, key);
    let keep = 0;
    for (const record of source) {
      if (references(record, ids)) rows(removed, key).push(record);
      else source[keep++] = record;
    }
    source.length = keep;
  }
  ensure(
    digest(removed) === install.digest,
    "The demo has changed or other records reference it. No changes were saved. Preserve the activity and reconcile it before retrying.",
  );
  delete state.demoFixtureInstall;
  return true;
}
function install(state: State, today: Date) {
  const { state: fixtures, tour } = buildFixtures(today);
  const ids = new Set<string>();
  for (const key of collections)
    for (const record of fixtures[key]) if ("id" in record) ids.add(record.id);
  for (const key of collections) {
    ensure(
      !state[key].some((record) => references(record, ids)),
      "A fixture ID is already in use outside the demo. No changes were saved.",
    );
    rows(state, key).push(...structuredClone(fixtures[key]));
  }
  state.demoFixtureInstall = {
    ids: [...ids],
    digest: digest(fixtures),
    installedOn: utcDay(today),
    tour,
  };
  return fixtures.events.length;
}

export async function updateFixtures(
  store: StateStore,
  action: "add" | "remove",
  today = new Date(),
) {
  if (action === "remove" && !(await store.read()).demoFixtureInstall)
    return "No demo data installed.";
  return store.transact((state) => {
    const hadInstall = uninstall(state);
    if (action === "remove")
      return hadInstall ? "Demo data removed." : "No demo data installed.";
    const count = install(state, today);
    return `Installed ${count} demo events and the guided tour for ${utcDay(today)} UTC.`;
  });
}

// An installed demo re-dates itself on the first request of each UTC day, so
// upcoming, open and completed events stay in those stages indefinitely. Persona
// IDs and session versions are stable, so tour sessions survive the refresh.
const failures = new Map<string, number>();
export async function rollDemo(
  store: StateStore,
  state: State,
  now = new Date(),
): Promise<State> {
  const current = state.demoFixtureInstall;
  if (!current || current.installedOn === utcDay(now)) return state;
  if ((failures.get(current.digest) ?? 0) > now.getTime()) return state;
  try {
    const rolled = await store.transact((latest) => {
      const installed = latest.demoFixtureInstall;
      if (!installed || installed.installedOn === utcDay(now)) return false;
      uninstall(latest);
      install(latest, now);
      return true;
    });
    return rolled ? await store.read() : state;
  } catch (error) {
    failures.set(current.digest, now.getTime() + 600_000);
    console.warn(
      "The demo could not be refreshed; serving the previous dates.",
      error instanceof Error ? error.message : error,
    );
    return state;
  }
}
