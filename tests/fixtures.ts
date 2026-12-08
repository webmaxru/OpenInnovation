import { randomUUID } from "node:crypto";
import type { Command } from "../src/lib/commands";
import { execute } from "../src/lib/domain";
import type { ProjectContent, State } from "../src/lib/model";
import { localSeed } from "../src/lib/seed";

export const NOW = "2026-12-08T12:00:00.000Z";
export const JUDGING = "2026-12-23T12:00:00.000Z";
export const content: ProjectContent = {
  title: "Community energy",
  summary: "Help neighbors reduce shared energy use.",
  description:
    "A functioning prototype that makes energy usage understandable and helps neighbors reduce waste together.",
  challengeId: "community",
  tags: ["energy", "design"],
  repositoryUrl: "https://example.com/repository",
  demoUrl: "",
  transcript: "",
  assetIds: [],
  answers: {},
};
export function fixture() {
  return localSeed(Date.parse(NOW));
}
export function act(
  state: State,
  actor: string,
  command: Command,
  now = NOW,
  key = randomUUID(),
) {
  const next = structuredClone(state);
  const result = execute(next, actor, command, key, now);
  Object.assign(state, next);
  return result;
}
export function register(state: State, userId: string, eventId = "demo-event") {
  const event = state.events.find((e) => e.id === eventId);
  if (!event) throw new Error("Fixture event missing");
  return act(state, userId, {
    type: "registration.save",
    eventId,
    version: 0,
    modes: ["participant"],
    invitations: true,
    venue: "Online",
    answers: {},
    confirm: true,
    consent: true,
    policyVersion: event.version,
  });
}
export function project(state: State, userId = "local-owner") {
  register(state, userId);
  return act(state, userId, {
    type: "project.create",
    eventId: "demo-event",
    data: structuredClone(content),
  }).id;
}
export function submitted(state: State) {
  const id = project(state);
  const receipt = act(state, "local-owner", {
    type: "submission.submit",
    projectId: id,
    version: 1,
    policyVersion: 1,
  });
  return { projectId: id, snapshotId: receipt.id };
}
export function reviewed(state: State) {
  const entry = submitted(state);
  const assignment = act(
    state,
    "local-admin",
    {
      type: "judge.assign",
      eventId: "demo-event",
      snapshotId: entry.snapshotId,
      judgeId: "local-judge",
    },
    JUDGING,
  );
  act(
    state,
    "local-judge",
    {
      type: "judge.review",
      assignmentId: assignment.id,
      version: 1,
      scores: {
        problem: 4,
        usefulness: 3,
        approach: 5,
        evidence: 4,
        responsibility: 3,
      },
      feedback: "Strong functional evidence, with further validation needed.",
      note: "",
      finalize: true,
    },
    JUDGING,
  );
  return { ...entry, assignmentId: assignment.id };
}
