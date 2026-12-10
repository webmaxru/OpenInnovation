import { randomUUID } from "node:crypto";
import { type Command, commandSchema, eventInput } from "../src/lib/commands";
import { execute } from "../src/lib/domain";
import {
  defaultRubric,
  type Event,
  emptyState,
  type TourPersona,
} from "../src/lib/model";
import { catalog } from "./catalog";

export const note = "this is a demonstrational event.";
export const titlePrefix = "Demo: ";
const accounts = {
  mira: ["Mira Vale", "Service design"],
  kit: ["Kit Alder", "Rapid prototyping"],
  noa: ["Noa Flint", "Wayfinding"],
  ren: ["Ren Lark", "Accessibility testing"],
  chair: ["Perry Moss", "Event facilitation"],
  judge: ["Ari Wren", "Prototype evaluation"],
  publisher: ["Jules Reed", "Awards publication"],
} as const;
type Persona = keyof typeof accounts;
type Slug = (typeof catalog)[number]["slug"];
const accountId = (persona: Persona) => `oi-fixture-person-${persona}`;

export function buildFixtures(today = new Date()) {
  const state = emptyState();
  const projects: Partial<Record<Slug, string>> = {};
  state.users = Object.entries(accounts).map(([key, [name, skills]]) => ({
    id: `oi-fixture-person-${key}`,
    name,
    skills,
    interests: "",
    bio: "Fictional event volunteer.",
    active: true,
    admin: false,
    directory: true,
    sessionVersion: 1,
  }));
  const midnight = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  for (const entry of catalog) {
    const at = (offset: number) =>
      new Date(midnight + (entry.start + offset) * 86_400_000).toISOString();
    const window = (open: number, close: number) => ({
      opensAt: at(open),
      closesAt: at(close),
    });
    const eventId = `oi-fixture-event-${entry.slug}`;
    const challenge = {
      id: entry.slug,
      title: entry.task,
      description: entry.brief,
    };
    const event: Event = {
      ...eventInput.parse({
        title: `${titlePrefix}${entry.title}`,
        summary: entry.summary,
        description: `${entry.description}\n\n${note}`,
        contact: "Contact the event organizer through the event workspace.",
        timezone: "UTC",
        visibility: "public",
        invitedUserIds: [],
        windows: {
          registration: window(0, 12),
          building: window(2, 16),
          submission: window(7, 16),
          judging: window(16, 20),
        },
        capacity: 40,
        teamLimit: 4,
        approvalRequired: false,
        requireCover: false,
        requireVideo: false,
        challenges: [challenge],
        venues: ["Online"],
        questions: [],
        projectQuestions: [],
        consent: "I agree to use fictional data and respect the other teams.",
        rubric: defaultRubric,
        quorum: 1,
      }),
      id: eventId,
      organizationId: state.organizationId,
      status: "published",
      version: 1,
    };
    state.events.push(event);
    for (const role of ["organizer", "chair", "judge", "publisher"] as const) {
      state.roles.push({
        eventId,
        userId: accountId(role === "organizer" ? "chair" : role),
        role,
      });
    }
    if (!("team" in entry)) continue; // Registration hasn't opened yet.

    const act = (day: number, who: Persona, cmd: Command) =>
      execute(
        state,
        accountId(who),
        commandSchema.parse(cmd),
        randomUUID(),
        at(day),
      ).id;
    const owner = entry.slug === "quiet-route" ? "noa" : "mira";
    const member = entry.slug === "repair-bench" ? "kit" : "ren";
    for (const person of [owner, member] as const) {
      act(1, person, {
        type: "registration.save",
        eventId,
        version: 0,
        policyVersion: 1,
        modes: ["participant"],
        venue: "Online",
        invitations: true,
        answers: {},
        confirm: true,
        consent: true,
      });
    }
    const projectId = act(2, owner, {
      type: "project.create",
      eventId,
      data: {
        title: entry.team.title,
        summary: entry.team.summary,
        description: entry.team.evidence,
        challengeId: challenge.id,
        tags: [entry.slug, "prototype"],
        answers: {},
        repositoryUrl: "",
        demoUrl: "",
        transcript: "",
        assetIds: [],
      },
    });
    projects[entry.slug] = projectId;
    const relationshipId = act(2, owner, {
      type: "team.invite",
      projectId,
      userId: accountId(member),
      role: "member",
    });
    act(3, member, {
      type: "team.respond",
      relationshipId,
      decision: "accept",
    });
    act(3, owner, { type: "project.publish", projectId, version: 2 });
    if (entry.start + 8 > 0) continue; // Still building.
    const snapshotId = act(8, owner, {
      type: "submission.submit",
      projectId,
      version: 3,
      policyVersion: 1,
    });
    if (entry.start + 21 > 0) continue; // Submissions are still open.
    const assignmentId = act(17, "chair", {
      type: "judge.assign",
      eventId,
      snapshotId,
      judgeId: accountId("judge"),
    });
    act(18, "judge", {
      type: "judge.review",
      assignmentId,
      version: 1,
      scores: {
        problem: 5,
        usefulness: 4,
        approach: 4,
        evidence: 5,
        responsibility: 4,
      },
      feedback:
        "The trial accounted for every crate, including the unmatched return.",
      note: "",
      finalize: true,
    });
    const resultId = act(20, "chair", {
      type: "results.propose",
      eventId,
      embargoAt: at(20),
      placements: [{ snapshotId, award: "Best field trial", place: 1 }],
      reason:
        "The mock exchange demonstrated both normal and exception handling.",
    });
    act(20, "publisher", { type: "results.approve", resultId });
    act(20, "publisher", { type: "results.publish", resultId });
    act(21, "chair", {
      type: "event.archive",
      eventId,
      version: 1,
      reason: "The exhibition and awards have concluded.",
    });
  }
  return { state, tour: { personas: tour(projects) } };
}

// The script travels with the data, so its links always match the current
// install. Copy avoids exact day counts in case a daily refresh is skipped.
function tour(projects: Partial<Record<Slug, string>>): TourPersona[] {
  const event = (slug: Slug) => `/events/oi-fixture-event-${slug}`;
  const project = (slug: Slug) =>
    `${event(slug)}/projects/${projects[slug] ?? ""}`;
  const persona = (
    key: Persona,
    role: string,
    blurb: string,
    steps: TourPersona["steps"],
  ) => ({ userId: accountId(key), name: accounts[key][0], role, blurb, steps });
  return [
    persona(
      "mira",
      "Participant",
      "Builds with a team, keeps live work separate from official submissions.",
      [
        {
          title: "A participant's workspace",
          body: "Mira's workspace collects her projects, registrations and team actions. Bench Ticket is still live work; Crate Chorus became an official, judged submission.",
          href: "/dashboard",
        },
        {
          title: "Building with a team",
          body: "Bench Ticket's owner edits the live project, tracks readiness and manages the team with Kit. Nothing reaches judges until an official snapshot is submitted.",
          href: project("repair-bench"),
        },
        {
          title: "After the awards",
          body: "Crate Chorus kept its official snapshot, the team and the release record. Community reactions never change scores.",
          href: project("market-crates"),
        },
        {
          title: "What's next",
          body: "Upcoming events publish their timeline, challenge and evaluation rubric before registration opens.",
          href: event("night-stop"),
        },
      ],
    ),
    persona(
      "judge",
      "Judge",
      "Scores only assigned official submissions against a shared rubric.",
      [
        {
          title: "A judge's assignments",
          body: "Ari reviewed the frozen Crate Chorus submission: rubric scores, written feedback and a finalized review. Live project edits cannot alter it.",
          href: `${event("market-crates")}/judging`,
        },
        {
          title: "Before assignments",
          body: "Quiet Route Lab is still accepting submissions, so nothing is assigned yet. The chair assigns entries after the submission window closes.",
          href: `${event("quiet-route")}/judging`,
        },
        {
          title: "Published team pages",
          body: "Judges can read published team pages, but score only the official snapshot they are assigned.",
          href: `${event("quiet-route")}/projects`,
        },
      ],
    ),
    persona(
      "chair",
      "Organizer and judging chair",
      "Runs the event, assigns judges and proposes results.",
      [
        {
          title: "Running an event",
          body: "Organizers work through registrations, delegated roles, surveys and a complete audit history from one place.",
          href: `${event("quiet-route")}/manage`,
        },
        {
          title: "Chairing the judging",
          body: "Perry sees review coverage and the provisional ranking, assigns independent judges and moderates reviews.",
          href: `${event("market-crates")}/judging`,
        },
        {
          title: "Human-approved results",
          body: "Perry proposed the award; an independent publisher approved and released it. The event was then archived.",
          href: `${event("market-crates")}/results`,
        },
        {
          title: "Preparing the next event",
          body: "Seed Library Exchange has not opened yet. Its windows, challenge, questions and rubric are configured before anyone registers.",
          href: `${event("seed-library")}/manage`,
        },
      ],
    ),
    persona(
      "publisher",
      "Results publisher",
      "Independently approves and releases the awards.",
      [
        {
          title: "Independent approval",
          body: "Jules sees the standings and the chair's proposal. Results stay private until a non-conflicted publisher approves and publishes them.",
          href: `${event("market-crates")}/judging`,
        },
        {
          title: "Released results",
          body: "Anyone can read the published award. The record shows who approved it and when.",
          href: `${event("market-crates")}/results`,
        },
      ],
    ),
  ];
}
