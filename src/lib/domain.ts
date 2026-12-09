import { createHash, randomUUID } from "node:crypto";
import type { Command } from "./commands";
import type {
  Answers,
  Assignment,
  CommandResult,
  Event,
  Project,
  Question,
  Role,
  Snapshot,
  State,
  User,
  Window,
} from "./model";

export class DomainError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function ensure(
  condition: unknown,
  message: string,
  status = 400,
): asserts condition {
  if (!condition) throw new DomainError(status, message);
}
export function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
export function activeUser(state: State, userId: string): User {
  const user = state.users.find((u) => u.id === userId && u.active);
  ensure(user, "Sign in with an active account to continue.", 401);
  return user;
}
export function hasRole(
  state: State,
  user: User,
  eventId: string,
  ...roles: Role[]
): boolean {
  return state.roles.some(
    (r) =>
      r.userId === user.id && r.eventId === eventId && roles.includes(r.role),
  );
}
export function organizer(state: State, user: User, eventId: string): boolean {
  return user.admin || hasRole(state, user, eventId, "organizer");
}
export function chair(state: State, user: User, eventId: string): boolean {
  return hasRole(state, user, eventId, "chair");
}
export function registered(
  state: State,
  userId: string,
  eventId: string,
): boolean {
  return state.registrations.some(
    (r) =>
      r.userId === userId && r.eventId === eventId && r.status === "confirmed",
  );
}
export function canSeeEvent(
  state: State,
  user: User | null,
  event: Event,
): boolean {
  if (
    user &&
    (user.admin ||
      state.roles.some((r) => r.userId === user.id && r.eventId === event.id))
  )
    return true;
  if (event.status === "draft") return false;
  return (
    event.visibility === "public" ||
    (!!user &&
      (event.visibility === "organization" ||
        event.invitedUserIds.includes(user.id)))
  );
}
export function eventById(state: State, user: User | null, id: string): Event {
  const event = state.events.find((e) => e.id === id);
  ensure(
    event && canSeeEvent(state, user, event),
    "Event not found or access is unavailable.",
    404,
  );
  return event;
}
export function eventCommunity(
  state: State,
  user: User | null,
  event: Event,
): boolean {
  return (
    !!user &&
    canSeeEvent(state, user, event) &&
    (registered(state, user.id, event.id) ||
      organizer(state, user, event.id) ||
      hasRole(state, user, event.id, "chair", "judge", "publisher"))
  );
}
export function isOpen(window: Window, now: string): boolean {
  return (
    Date.parse(window.opensAt) <= Date.parse(now) &&
    Date.parse(now) < Date.parse(window.closesAt)
  );
}
export function requireWindow(
  event: Event,
  kind: keyof Event["windows"],
  now: string,
) {
  ensure(
    event.status === "published",
    "This event is not open for changes.",
    409,
  );
  ensure(
    isOpen(event.windows[kind], now),
    `The ${kind} window is closed. Check the event schedule.`,
    409,
  );
}
function checkVersion(actual: number, expected: number) {
  ensure(
    actual === expected,
    "This record changed since you opened it. Refresh and reconcile your edits before saving.",
    409,
  );
}
export function member(project: Project, userId: string) {
  return project.members.some((m) => m.userId === userId);
}
export function owner(project: Project, userId: string) {
  return project.members.some((m) => m.userId === userId && m.role === "owner");
}
export function visibleProject(state: State, user: User, id: string): Project {
  const project = state.projects.find((p) => p.id === id && !p.deleted);
  ensure(project, "Project not found.", 404);
  const event = eventById(state, user, project.eventId);
  ensure(
    member(project, user.id) ||
      (!!project.published && eventCommunity(state, user, event)),
    "Project not found.",
    404,
  );
  return project;
}
export function ownProject(state: State, user: User, id: string): Project {
  const project = visibleProject(state, user, id);
  ensure(
    owner(project, user.id) && registered(state, user.id, project.eventId),
    "An active registered project owner must perform this action.",
    403,
  );
  return project;
}
export function validateAnswers(
  questions: Question[],
  answers: Answers,
  complete: boolean,
) {
  ensure(
    Object.keys(answers).every((key) => questions.some((q) => q.id === key)),
    "Answers contain an unknown question.",
  );
  for (const q of questions) {
    const value = answers[q.id];
    const empty =
      value === undefined ||
      value === "" ||
      value === false ||
      (Array.isArray(value) && value.length === 0);
    if (empty) {
      ensure(!complete || !q.required, `Complete "${q.label}".`);
      continue;
    }
    if (q.kind === "checkbox")
      ensure(value === true, `Invalid acknowledgement: ${q.label}.`);
    else if (q.kind === "multiselect")
      ensure(
        Array.isArray(value) && value.every((v) => q.options.includes(v)),
        `Choose valid options for ${q.label}.`,
      );
    else {
      ensure(typeof value === "string", `Enter text for ${q.label}.`);
      if (q.kind === "select")
        ensure(
          q.options.includes(value),
          `Choose a valid option for ${q.label}.`,
        );
      if (q.kind === "url") {
        let valid = false;
        try {
          valid = new URL(value).protocol === "https:";
        } catch {
          /* The validation below reports malformed URLs. */
        }
        ensure(valid, `Enter an HTTPS URL for ${q.label}.`);
      }
    }
  }
}
export function readiness(
  state: State,
  project: Project,
  event: Event,
): string[] {
  const blockers: string[] = [];
  if (!project.content.title.trim()) blockers.push("Add a project title.");
  if (!project.content.summary.trim()) blockers.push("Add a short summary.");
  if (project.content.description.trim().length < 30)
    blockers.push(
      "Describe the problem, solution and evidence (at least 30 characters).",
    );
  if (!event.challenges.some((c) => c.id === project.content.challengeId))
    blockers.push("Choose a current challenge.");
  if (!project.members.some((m) => m.role === "owner"))
    blockers.push("An owner is required.");
  if (
    project.members.some(
      (m) =>
        !registered(state, m.userId, event.id) ||
        !state.users.find((u) => u.id === m.userId)?.active,
    )
  )
    blockers.push(
      "All team members must have active, confirmed registrations.",
    );
  const assets = project.content.assetIds.map((id) =>
    state.assets.find((a) => a.id === id && a.projectId === project.id),
  );
  if (assets.some((a) => !a))
    blockers.push("Wait for every media upload to finish processing.");
  if (
    event.requireCover &&
    !assets.some((a) => a?.contentType === "image/webp")
  )
    blockers.push("Upload a processed cover image.");
  if (event.requireVideo && !assets.some((a) => a?.contentType === "video/mp4"))
    blockers.push("Upload a processed demo video.");
  if (
    assets.some((a) => a?.contentType === "video/mp4") &&
    !project.content.transcript.trim()
  )
    blockers.push("Add an accessible transcript for the demo.");
  try {
    validateAnswers(event.projectQuestions, project.content.answers, true);
  } catch (error) {
    if (error instanceof DomainError) blockers.push(error.message);
    else throw error;
  }
  return blockers;
}
function notify(
  state: State,
  users: string[],
  eventId: string,
  text: string,
  href: string,
  at: string,
) {
  for (const userId of new Set(users))
    state.notifications.push({
      id: randomUUID(),
      userId,
      eventId,
      text,
      href,
      read: false,
      at,
    });
}
function audit(
  state: State,
  actor: string,
  action: string,
  eventId: string,
  targetId: string,
  reason: string,
  at: string,
) {
  state.audit.push({
    id: randomUUID(),
    actor,
    action,
    eventId,
    targetId,
    reason,
    at,
  });
}
function promoteRegistration(state: State, event: Event, now: string) {
  const count = state.registrations.filter(
    (r) => r.eventId === event.id && r.status === "confirmed",
  ).length;
  const waiting = state.registrations.filter(
    (r) =>
      r.eventId === event.id &&
      r.status === "waitlisted" &&
      state.users.some((u) => u.id === r.userId && u.active),
  );
  if (
    count < event.capacity &&
    waiting[0] &&
    event.status === "published" &&
    isOpen(event.windows.registration, now)
  ) {
    waiting[0].status = "confirmed";
    waiting[0].version++;
    notify(
      state,
      [waiting[0].userId],
      event.id,
      "A place opened: your registration is confirmed.",
      `/events/${event.id}`,
      now,
    );
  }
}
function ensureNotSoleOwner(state: State, userId: string, eventId: string) {
  ensure(
    !state.projects.some(
      (p) =>
        p.eventId === eventId &&
        !p.deleted &&
        owner(p, userId) &&
        p.members.filter((m) => m.role === "owner").length === 1,
    ),
    "Transfer ownership before leaving or suspending the last owner.",
    409,
  );
}
function invalidateAssignments(
  state: State,
  projectId: string,
  reason: string,
  now: string,
) {
  for (const a of state.assignments.filter(
    (a) =>
      state.snapshots.some(
        (s) => s.id === a.snapshotId && s.projectId === projectId,
      ) &&
      a.status !== "conflict" &&
      a.status !== "excluded",
  )) {
    a.history.push({
      scores: structuredClone(a.scores),
      feedback: a.feedback,
      at: now,
      reason,
    });
    a.status = "excluded";
    a.version++;
    notify(
      state,
      [a.judgeId],
      a.eventId,
      "An assignment was withdrawn. Its review is excluded.",
      `/events/${a.eventId}/judging`,
      now,
    );
  }
}
export function reviewTotal(assignment: Assignment): number {
  // Integer weights and scores keep the numerator exact; round only in the UI.
  return (
    assignment.rubric.reduce(
      (n, c) => n + c.weight * ((assignment.scores[c.id] ?? 1) - 1),
      0,
    ) / 4
  );
}
export function validAssignment(state: State, assignment: Assignment): boolean {
  const snapshot = state.snapshots.find((s) => s.id === assignment.snapshotId);
  const project =
    snapshot && state.projects.find((p) => p.id === snapshot.projectId);
  const user = state.users.find((u) => u.id === assignment.judgeId && u.active);
  return !!(
    snapshot &&
    project &&
    user &&
    project.officialSnapshotId === snapshot.id &&
    !snapshot.members.some((m) => m.userId === user.id) &&
    !member(project, user.id) &&
    hasRole(state, user, assignment.eventId, "judge") &&
    assignment.status !== "conflict" &&
    assignment.status !== "excluded"
  );
}
export function standings(state: State, eventId: string) {
  return state.projects
    .filter((p) => p.eventId === eventId && p.officialSnapshotId)
    .map((p) => {
      const snapshot = state.snapshots.find(
        (s) => s.id === p.officialSnapshotId,
      );
      ensure(snapshot, "Official snapshot is missing. Contact support.", 500);
      const reviews = state.assignments.filter(
        (a) =>
          a.snapshotId === snapshot.id &&
          a.status === "finalized" &&
          validAssignment(state, a),
      );
      const sum = reviews.reduce((n, a) => n + reviewTotal(a) * 4, 0);
      return {
        snapshotId: snapshot.id,
        projectId: p.id,
        title: snapshot.content.title,
        challengeId: snapshot.challenge.id,
        reviews: reviews.length,
        score: reviews.length ? sum / (4 * reviews.length) : null,
        sum,
      };
    })
    .sort((a, b) => {
      if (!a.reviews || !b.reviews) return b.reviews - a.reviews;
      return b.sum * a.reviews - a.sum * b.reviews;
    });
}
function competitionHash(state: State, eventId: string) {
  return hash({
    eventVersion: state.events.find((e) => e.id === eventId)?.version,
    entries: standings(state, eventId),
    reviews: state.assignments
      .filter((a) => a.eventId === eventId)
      .map((a) => ({
        id: a.id,
        version: a.version,
        valid: validAssignment(state, a),
        scores: a.scores,
        status: a.status,
      })),
  });
}
function ensureCoverage(state: State, event: Event) {
  const rows = standings(state, event.id);
  ensure(
    rows.length > 0 && rows.every((row) => row.reviews >= event.quorum),
    "Every active submission must meet the finalized review quorum before results can proceed.",
    409,
  );
}
function ensureUnconflicted(state: State, user: User, eventId: string) {
  ensure(
    !state.snapshots.some(
      (s) =>
        s.eventId === eventId && s.members.some((m) => m.userId === user.id),
    ),
    "Recuse yourself: a team member cannot recommend, approve or publish this event's results.",
    403,
  );
}
function communityTarget(state: State, user: User, targetId: string) {
  const project = state.projects.find(
    (p) => p.id === targetId && !p.deleted && p.published,
  );
  const idea = state.ideas.find((i) => i.id === targetId);
  const eventId = project?.eventId ?? idea?.eventId;
  ensure(eventId, "Item not found.", 404);
  const event = eventById(state, user, eventId);
  ensure(eventCommunity(state, user, event), "Item not found.", 404);
  ensure(event.status === "published", "Archived events are read-only.", 409);
  return event;
}

export function execute(
  state: State,
  userId: string,
  command: Command,
  key: string,
  now = new Date().toISOString(),
): CommandResult {
  const user = activeUser(state, userId);
  const digest = hash(command);
  const prior = state.operations.find(
    (op) => op.actor === userId && op.key === key,
  );
  if (prior) {
    ensure(
      prior.digest === digest,
      "This operation key was already used for different data.",
      409,
    );
    return prior.result;
  }
  let targetId = user.id;
  let eventId = "";
  let message = "Changes saved.";
  const reason = "reason" in command ? command.reason : "";
  switch (command.type) {
    case "profile.save": {
      Object.assign(user, {
        name: command.name,
        skills: command.skills,
        interests: command.interests,
        bio: command.bio,
        directory: command.directory,
      });
      break;
    }
    case "user.access": {
      ensure(
        user.admin && command.userId !== user.id,
        "Only an organization admin can change another account's access.",
        403,
      );
      const target = state.users.find((u) => u.id === command.userId);
      ensure(
        target && !target.admin,
        "Account is unavailable for this change.",
        404,
      );
      target.active = command.active;
      target.sessionVersion++;
      targetId = target.id;
      break;
    }
    case "event.create": {
      ensure(user.admin, "Organization administrator access is required.", 403);
      const event: Event = {
        ...command.data,
        id: randomUUID(),
        organizationId: state.organizationId,
        version: 1,
        status: "draft",
      };
      state.events.push(event);
      state.roles.push({
        eventId: event.id,
        userId: user.id,
        role: "organizer",
      });
      targetId = eventId = event.id;
      message = "Event draft created. Review it before publishing.";
      break;
    }
    case "event.clone": {
      const source = eventById(state, user, command.eventId);
      ensure(user.admin, "Organization administrator access is required.", 403);
      const event: Event = {
        ...structuredClone(source),
        id: randomUUID(),
        version: 1,
        title: command.title,
        status: "draft",
        invitedUserIds: [],
      };
      state.events.push(event);
      state.roles.push({
        eventId: event.id,
        userId: user.id,
        role: "organizer",
      });
      targetId = eventId = event.id;
      message =
        "Configuration cloned. No people, entries or reviews were copied.";
      break;
    }
    case "event.save":
    case "event.publish":
    case "event.archive": {
      const event = eventById(state, user, command.eventId);
      eventId = targetId = event.id;
      ensure(
        organizer(state, user, event.id),
        "Event organizer access is required.",
        403,
      );
      checkVersion(event.version, command.version);
      if (command.type === "event.save") {
        ensure(
          event.status !== "archived",
          "Archived events are read-only.",
          409,
        );
        if (state.assignments.some((a) => a.eventId === event.id)) {
          ensure(
            hash(event.rubric) === hash(command.data.rubric) &&
              event.quorum === command.data.quorum &&
              hash(event.windows.submission) ===
                hash(command.data.windows.submission),
            "Rubric, quorum and submission window are locked once judging starts. Create a separate event for a new competition.",
            409,
          );
        }
        ensure(
          command.data.capacity >=
            state.registrations.filter(
              (r) => r.eventId === event.id && r.status === "confirmed",
            ).length,
          "Capacity cannot be lower than confirmed attendance.",
        );
        ensure(
          !state.projects.some(
            (p) =>
              p.eventId === event.id &&
              !p.deleted &&
              p.members.length > command.data.teamLimit,
          ),
          "Team limit would invalidate an existing team.",
        );
        ensure(
          state.projects
            .filter(
              (p) =>
                p.eventId === event.id && !p.deleted && p.content.challengeId,
            )
            .every((p) =>
              command.data.challenges.some(
                (c) => c.id === p.content.challengeId,
              ),
            ),
          "Keep challenges used by existing projects.",
        );
        Object.assign(event, command.data);
        event.version++;
        notify(
          state,
          state.registrations
            .filter((r) => r.eventId === event.id && r.status === "confirmed")
            .map((r) => r.userId),
          event.id,
          "Event rules or deadlines changed. Review the updated event information.",
          `/events/${event.id}`,
          now,
        );
      } else if (command.type === "event.publish") {
        ensure(event.status === "draft", "Only a draft can be published.", 409);
        event.status = "published";
        event.version++;
        message = "Event published.";
      } else {
        event.status = "archived";
        event.version++;
        message = "Event archived; participant activity is now read-only.";
      }
      break;
    }
    case "role.set": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      targetId = command.userId;
      ensure(
        user.admin ||
          (organizer(state, user, event.id) && command.role === "judge"),
        "This role requires an organization administrator.",
        403,
      );
      activeUser(state, command.userId);
      state.roles = state.roles.filter(
        (r) =>
          !(
            r.eventId === event.id &&
            r.userId === command.userId &&
            r.role === command.role
          ),
      );
      if (command.enabled)
        state.roles.push({
          eventId: event.id,
          userId: command.userId,
          role: command.role,
        });
      notify(
        state,
        [command.userId],
        event.id,
        `Your ${command.role} access was ${command.enabled ? "granted" : "revoked"}.`,
        `/events/${event.id}`,
        now,
      );
      break;
    }
    case "registration.save": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      requireWindow(event, "registration", now);
      checkVersion(event.version, command.policyVersion);
      const previous = state.registrations.find(
        (r) => r.eventId === event.id && r.userId === user.id,
      );
      checkVersion(previous?.version ?? 0, command.version);
      ensure(
        !previous || !["suspended", "rejected"].includes(previous.status),
        "An organizer must resolve this registration.",
        403,
      );
      ensure(event.venues.includes(command.venue), "Choose a current venue.");
      ensure(
        !previous || previous.status !== "confirmed" || command.confirm,
        "A confirmed registration cannot be changed to an incomplete draft.",
      );
      validateAnswers(event.questions, command.answers, command.confirm);
      ensure(
        !command.confirm || command.consent,
        "Accept the event participation policy before confirming.",
      );
      const count = state.registrations.filter(
        (r) =>
          r.eventId === event.id &&
          r.status === "confirmed" &&
          r.userId !== user.id,
      ).length;
      const status = !command.confirm
        ? "draft"
        : previous?.status === "confirmed"
          ? "confirmed"
          : event.approvalRequired
            ? "pending"
            : count < event.capacity
              ? "confirmed"
              : "waitlisted";
      const record = {
        id: previous?.id ?? randomUUID(),
        eventId,
        userId,
        version: (previous?.version ?? 0) + 1,
        status,
        modes: [...new Set(command.modes)],
        invitations: command.invitations,
        venue: command.venue,
        answers: command.answers,
        policyVersion: event.version,
        consent: command.consent ? event.consent : "",
        createdAt: previous?.createdAt ?? now,
      } satisfies State["registrations"][number];
      if (previous) Object.assign(previous, record);
      else state.registrations.push(record);
      targetId = record.id;
      message = `Registration ${status}.`;
      if (command.confirm)
        notify(state, [user.id], event.id, message, `/events/${event.id}`, now);
      break;
    }
    case "registration.withdraw":
    case "registration.decide": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      ensure(event.status === "published", "This event is read-only.", 409);
      const targetUser =
        command.type === "registration.withdraw" ? user.id : command.userId;
      const record = state.registrations.find(
        (r) => r.eventId === event.id && r.userId === targetUser,
      );
      ensure(record, "Registration not found.", 404);
      targetId = record.id;
      if (command.type === "registration.withdraw") {
        ensureNotSoleOwner(state, targetUser, event.id);
        record.status = "withdrawn";
      } else {
        ensure(
          organizer(state, user, event.id),
          "Organizer access is required.",
          403,
        );
        if (
          command.decision === "approve" ||
          command.decision === "reinstate"
        ) {
          ensure(
            command.decision === "approve"
              ? record.status === "pending"
              : ["suspended", "rejected"].includes(record.status),
            "This registration is not awaiting that decision.",
            409,
          );
          const count = state.registrations.filter(
            (r) =>
              r.eventId === event.id &&
              r.status === "confirmed" &&
              r.id !== record.id,
          ).length;
          activeUser(state, targetUser);
          record.status = count < event.capacity ? "confirmed" : "waitlisted";
        } else {
          ensureNotSoleOwner(state, targetUser, event.id);
          record.status =
            command.decision === "reject" ? "rejected" : "suspended";
        }
      }
      record.version++;
      if (record.status !== "confirmed") {
        for (const relation of state.relationships.filter(
          (r) =>
            r.userId === targetUser &&
            r.state === "pending" &&
            state.projects.some(
              (p) => p.id === r.projectId && p.eventId === event.id,
            ),
        ))
          relation.state = "withdrawn";
        for (const p of state.projects.filter(
          (p) => p.eventId === event.id && member(p, targetUser),
        )) {
          p.members = p.members.filter((m) => m.userId !== targetUser);
          p.version++;
        }
      }
      promoteRegistration(state, event, now);
      notify(
        state,
        [targetUser],
        event.id,
        `Your registration is ${record.status}.`,
        `/events/${event.id}`,
        now,
      );
      message = `Registration ${record.status}.`;
      break;
    }
    case "project.create": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      requireWindow(event, "building", now);
      ensure(
        registered(state, user.id, event.id),
        "Confirm your registration before creating a project.",
        403,
      );
      ensure(
        command.data.assetIds.length === 0,
        "Upload media after creating the project.",
      );
      ensure(
        !command.data.challengeId ||
          event.challenges.some((c) => c.id === command.data.challengeId),
        "Choose a current challenge.",
      );
      validateAnswers(event.projectQuestions, command.data.answers, false);
      if (command.sourceIdeaId)
        ensure(
          state.ideas.some(
            (i) => i.id === command.sourceIdeaId && i.eventId === event.id,
          ),
          "Source idea not found.",
          404,
        );
      const project: Project = {
        id: randomUUID(),
        eventId,
        version: 1,
        content: command.data,
        published: null,
        members: [{ userId, role: "owner" }],
        recruiting: false,
        deleted: false,
        officialSnapshotId: null,
        history: [],
        ...(command.sourceIdeaId ? { sourceIdeaId: command.sourceIdeaId } : {}),
      };
      state.projects.push(project);
      targetId = project.id;
      message = "Private project created. Only your team can see it.";
      break;
    }
    case "project.save":
    case "project.publish":
    case "project.delete": {
      const project = ownProject(state, user, command.projectId);
      targetId = project.id;
      eventId = project.eventId;
      const event = eventById(state, user, eventId);
      requireWindow(event, "building", now);
      checkVersion(project.version, command.version);
      if (command.type === "project.save") {
        ensure(
          !command.data.challengeId ||
            event.challenges.some((c) => c.id === command.data.challengeId),
          "Choose a current challenge.",
        );
        ensure(
          command.data.assetIds.every((id) =>
            state.assets.some((a) => a.id === id && a.projectId === project.id),
          ),
          "Media must belong to this project and finish processing.",
        );
        validateAnswers(event.projectQuestions, command.data.answers, false);
        project.history.push({
          version: project.version,
          content: structuredClone(project.content),
          editor: user.id,
          at: now,
        });
        project.content = command.data;
        project.recruiting = command.recruiting;
      } else if (command.type === "project.publish") {
        ensure(
          project.content.summary.trim(),
          "Add a summary before publishing.",
        );
        project.published = structuredClone(project.content);
        message =
          "Project page published to the event community. This is not an official submission.";
      } else {
        ensure(
          project.content.title === command.title,
          "Type the exact project title to confirm deletion.",
        );
        ensure(
          !project.officialSnapshotId,
          "Withdraw the official submission before deleting the workspace.",
          409,
        );
        project.deleted = true;
        project.published = null;
        for (const r of state.relationships.filter(
          (r) => r.projectId === project.id && r.state === "pending",
        ))
          r.state = "withdrawn";
        message = "Workspace deleted. Submission history is retained.";
      }
      project.version++;
      break;
    }
    case "team.invite":
    case "team.request": {
      const project =
        command.type === "team.invite"
          ? ownProject(state, user, command.projectId)
          : visibleProject(state, user, command.projectId);
      eventId = project.eventId;
      const event = eventById(state, user, eventId);
      requireWindow(event, "building", now);
      const targetUser =
        command.type === "team.invite" ? command.userId : user.id;
      ensure(
        registered(state, targetUser, eventId),
        "A confirmed registration is required.",
        403,
      );
      activeUser(state, targetUser);
      ensure(
        !member(project, targetUser),
        "This person already belongs to the team.",
        409,
      );
      if (command.type === "team.request")
        ensure(
          project.recruiting && project.published,
          "This project is not accepting join requests.",
          409,
        );
      else
        ensure(
          state.registrations.find(
            (r) => r.userId === targetUser && r.eventId === eventId,
          )?.invitations,
          "This participant is not accepting invitations.",
          409,
        );
      ensure(
        !state.relationships.some(
          (r) =>
            r.projectId === project.id &&
            r.userId === targetUser &&
            r.state === "pending" &&
            r.expiresAt > now,
        ),
        "A team invitation or request is already pending.",
        409,
      );
      const relation = {
        id: randomUUID(),
        projectId: project.id,
        userId: targetUser,
        kind:
          command.type === "team.invite"
            ? ("invitation" as const)
            : ("request" as const),
        role:
          command.type === "team.invite" ? command.role : ("member" as const),
        state: "pending" as const,
        expiresAt: event.windows.building.closesAt,
      };
      state.relationships.push(relation);
      targetId = relation.id;
      notify(
        state,
        command.type === "team.invite"
          ? [targetUser]
          : project.members
              .filter((m) => m.role === "owner")
              .map((m) => m.userId),
        eventId,
        `A team ${relation.kind} needs your response.`,
        `/events/${eventId}/projects/${project.id}`,
        now,
      );
      message = `Team ${relation.kind} sent.`;
      break;
    }
    case "team.respond": {
      const relation = state.relationships.find(
        (r) => r.id === command.relationshipId,
      );
      ensure(relation, "Team action not found.", 404);
      const project = state.projects.find(
        (p) => p.id === relation.projectId && !p.deleted,
      );
      ensure(project, "Project not found.", 404);
      eventId = project.eventId;
      targetId = relation.id;
      const event = eventById(state, user, eventId);
      requireWindow(event, "building", now);
      const recipient =
        relation.kind === "invitation"
          ? user.id === relation.userId
          : owner(project, user.id);
      const sender =
        relation.kind === "invitation"
          ? owner(project, user.id)
          : user.id === relation.userId;
      ensure(
        command.decision === "withdraw" ? sender : recipient,
        "You cannot respond to this team action.",
        403,
      );
      ensure(
        relation.state === "pending" && relation.expiresAt > now,
        "This team action is no longer pending.",
        409,
      );
      if (command.decision === "accept") {
        ensure(
          registered(state, user.id, eventId) &&
            registered(state, relation.userId, eventId),
          "Active registrations are required.",
          403,
        );
        activeUser(state, relation.userId);
        if (!member(project, relation.userId)) {
          ensure(
            project.members.length < event.teamLimit,
            "The team is full.",
            409,
          );
          project.members.push({
            userId: relation.userId,
            role: relation.role,
          });
          project.version++;
        }
        relation.state = "accepted";
        for (const r of state.relationships.filter(
          (r) =>
            r.id !== relation.id &&
            r.projectId === project.id &&
            r.userId === relation.userId &&
            r.state === "pending",
        ))
          r.state = "withdrawn";
      } else
        relation.state =
          command.decision === "decline" ? "declined" : "withdrawn";
      notify(
        state,
        [relation.userId, ...project.members.map((m) => m.userId)],
        eventId,
        `Team ${relation.kind} ${relation.state}.`,
        `/events/${eventId}/projects/${project.id}`,
        now,
      );
      message = `Team ${relation.state}.`;
      break;
    }
    case "team.member": {
      const project = visibleProject(state, user, command.projectId);
      eventId = project.eventId;
      targetId = project.id;
      const event = eventById(state, user, eventId);
      requireWindow(event, "building", now);
      checkVersion(project.version, command.version);
      ensure(
        registered(state, user.id, eventId) &&
          (owner(project, user.id) ||
            (command.userId === user.id && command.role === "remove")),
        "Owner access is required.",
        403,
      );
      const target = project.members.find((m) => m.userId === command.userId);
      ensure(target, "Team member not found.", 404);
      ensure(
        !(
          target.role === "owner" &&
          command.role !== "owner" &&
          project.members.filter((m) => m.role === "owner").length === 1
        ),
        "Transfer ownership before removing the last owner.",
        409,
      );
      if (command.role === "remove")
        project.members = project.members.filter(
          (m) => m.userId !== target.userId,
        );
      else target.role = command.role;
      project.version++;
      notify(
        state,
        [command.userId],
        eventId,
        "Your team membership changed.",
        `/events/${eventId}`,
        now,
      );
      break;
    }
    case "submission.submit": {
      const project = ownProject(state, user, command.projectId);
      eventId = project.eventId;
      const event = eventById(state, user, eventId);
      requireWindow(event, "submission", now);
      checkVersion(project.version, command.version);
      checkVersion(event.version, command.policyVersion);
      ensure(
        !state.assignments.some((a) =>
          state.snapshots.some(
            (s) => s.id === a.snapshotId && s.projectId === project.id,
          ),
        ),
        "Judging has started. An official submission cannot be replaced.",
        409,
      );
      const blockers = readiness(state, project, event);
      ensure(blockers.length === 0, blockers.join(" "), 422);
      const challenge = event.challenges.find(
        (c) => c.id === project.content.challengeId,
      );
      ensure(challenge, "Choose a challenge.");
      const data = {
        id: randomUUID(),
        eventId,
        projectId: project.id,
        number:
          state.snapshots.filter((s) => s.projectId === project.id).length + 1,
        projectVersion: project.version,
        policyVersion: event.version,
        content: structuredClone(project.content),
        members: project.members.map((m) => ({
          ...m,
          name:
            state.users.find((u) => u.id === m.userId)?.name ??
            "Former participant",
        })),
        assets: structuredClone(
          state.assets.filter((a) => project.content.assetIds.includes(a.id)),
        ),
        challenge: structuredClone(challenge),
        submittedBy: user.id,
        submittedAt: now,
      };
      const snapshot: Snapshot = { ...data, hash: hash(data) };
      state.snapshots.push(snapshot);
      project.officialSnapshotId = snapshot.id;
      targetId = snapshot.id;
      message = `Official version ${snapshot.number} accepted. Receipt: ${snapshot.id}`;
      notify(
        state,
        project.members.map((m) => m.userId),
        eventId,
        message,
        `/events/${eventId}/projects/${project.id}`,
        now,
      );
      break;
    }
    case "submission.withdraw":
    case "submission.disqualify": {
      const project =
        command.type === "submission.withdraw"
          ? ownProject(state, user, command.projectId)
          : state.projects.find((p) => p.id === command.projectId);
      ensure(project, "Project not found.", 404);
      eventId = project.eventId;
      targetId = project.id;
      const event = eventById(state, user, eventId);
      if (command.type === "submission.disqualify")
        ensure(
          organizer(state, user, event.id),
          "Organizer access required.",
          403,
        );
      else requireWindow(event, "submission", now);
      ensure(
        !state.results.some((r) => r.eventId === event.id && r.publishedAt),
        "Published results require a separately reviewed correction; entries are locked.",
        409,
      );
      ensure(
        project.officialSnapshotId,
        "There is no active official submission.",
        409,
      );
      project.officialSnapshotId = null;
      invalidateAssignments(state, project.id, reason, now);
      notify(
        state,
        project.members.map((m) => m.userId),
        eventId,
        "The official submission was withdrawn from judging.",
        `/events/${eventId}/projects/${project.id}`,
        now,
      );
      message =
        "Submission removed from the active judging pool. History is retained.";
      break;
    }
    case "judge.assign": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      ensure(
        chair(state, user, event.id),
        "Judging chair access is required.",
        403,
      );
      requireWindow(event, "judging", now);
      ensure(
        !state.results.some((r) => r.eventId === event.id && r.publishedAt),
        "Published competitions are locked.",
        409,
      );
      const snapshot = state.snapshots.find(
        (s) => s.id === command.snapshotId && s.eventId === event.id,
      );
      const project =
        snapshot &&
        state.projects.find(
          (p) =>
            p.id === snapshot.projectId && p.officialSnapshotId === snapshot.id,
        );
      ensure(snapshot && project, "Active official submission not found.", 404);
      const judge = activeUser(state, command.judgeId);
      ensure(
        hasRole(state, judge, event.id, "judge"),
        "Appoint this person as a judge first.",
        403,
      );
      ensure(
        !snapshot.members.some((m) => m.userId === judge.id) &&
          !member(project, judge.id),
        "A team member cannot judge their own submission.",
        403,
      );
      ensure(
        !state.assignments.some(
          (a) => a.snapshotId === snapshot.id && a.judgeId === judge.id,
        ),
        "This judge already has an assignment or conflict for this entry.",
        409,
      );
      const assignment: Assignment = {
        id: randomUUID(),
        eventId,
        snapshotId: snapshot.id,
        judgeId: judge.id,
        rubric: structuredClone(event.rubric),
        version: 1,
        status: "assigned",
        scores: {},
        feedback: "",
        note: "",
        history: [],
      };
      state.assignments.push(assignment);
      targetId = assignment.id;
      notify(
        state,
        [judge.id],
        eventId,
        "A new official submission is assigned to you.",
        `/events/${eventId}/judging`,
        now,
      );
      message = "Judge assigned to the immutable snapshot.";
      break;
    }
    case "judge.review":
    case "judge.conflict":
    case "judge.moderate": {
      const assignment = state.assignments.find(
        (a) => a.id === command.assignmentId,
      );
      ensure(assignment, "Assignment not found.", 404);
      eventId = assignment.eventId;
      targetId = assignment.id;
      const event = eventById(state, user, eventId);
      ensure(
        !state.results.some((r) => r.eventId === event.id && r.publishedAt),
        "Published competitions are locked; contact the organizer for a correction process.",
        409,
      );
      if (command.type === "judge.moderate") {
        ensure(
          chair(state, user, eventId) && assignment.judgeId !== user.id,
          "An independent chair must moderate the review.",
          403,
        );
        ensureUnconflicted(state, user, eventId);
        ensure(
          assignment.status !== "conflict",
          "A declared conflict cannot be reopened.",
          409,
        );
        assignment.history.push({
          scores: structuredClone(assignment.scores),
          feedback: assignment.feedback,
          at: now,
          reason,
        });
        assignment.status = command.action === "reopen" ? "draft" : "excluded";
        assignment.version++;
        notify(
          state,
          [assignment.judgeId],
          eventId,
          `Your review was ${command.action === "reopen" ? "reopened" : "excluded"} by the chair.`,
          `/events/${eventId}/judging`,
          now,
        );
      } else {
        ensure(
          assignment.judgeId === user.id &&
            hasRole(state, user, eventId, "judge"),
          "Assignment not found.",
          404,
        );
        if (command.type === "judge.conflict") {
          assignment.history.push({
            scores: structuredClone(assignment.scores),
            feedback: assignment.feedback,
            at: now,
            reason,
          });
          assignment.status = "conflict";
          assignment.note = reason;
          assignment.version++;
          message =
            "Conflict recorded. Access to the evidence and its score contribution are removed.";
        } else {
          requireWindow(event, "judging", now);
          ensure(
            validAssignment(state, assignment),
            "This assignment is unavailable.",
            403,
          );
          checkVersion(assignment.version, command.version);
          ensure(
            assignment.status !== "finalized",
            "A finalized review must be reopened by the chair.",
            409,
          );
          ensure(
            Object.keys(command.scores).every((id) =>
              assignment.rubric.some((c) => c.id === id),
            ),
            "Scores contain an unknown criterion.",
          );
          if (command.finalize) {
            ensure(
              assignment.rubric.every(
                (c) => typeof command.scores[c.id] === "number",
              ),
              "Score every criterion before finalizing.",
              422,
            );
            ensure(
              command.feedback.trim().length >= 10,
              "Add an evidence-based rationale (at least 10 characters).",
              422,
            );
          }
          assignment.history.push({
            scores: structuredClone(assignment.scores),
            feedback: assignment.feedback,
            at: now,
            reason: command.finalize ? "finalize" : "draft",
          });
          assignment.scores = command.scores;
          assignment.feedback = command.feedback;
          assignment.note = command.note;
          assignment.status = command.finalize ? "finalized" : "draft";
          assignment.version++;
          message = command.finalize
            ? "Review finalized and locked."
            : "Review draft saved.";
        }
      }
      break;
    }
    case "results.propose": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      ensure(
        chair(state, user, eventId),
        "Judging chair access is required.",
        403,
      );
      ensureUnconflicted(state, user, eventId);
      ensure(event.status === "published", "Event must be published.", 409);
      ensureCoverage(state, event);
      const rows = standings(state, eventId);
      ensure(
        command.placements.every((p) =>
          rows.some((r) => r.snapshotId === p.snapshotId),
        ),
        "Awards must reference active official submissions.",
      );
      ensure(
        new Set(command.placements.map((p) => `${p.snapshotId}:${p.award}`))
          .size === command.placements.length,
        "Duplicate awards are not allowed.",
      );
      const result = {
        id: randomUUID(),
        eventId,
        version: state.results.filter((r) => r.eventId === eventId).length + 1,
        evidenceHash: competitionHash(state, eventId),
        placements: command.placements,
        reason,
        createdBy: user.id,
        approvedBy: null,
        publishedAt: null,
        embargoAt: command.embargoAt,
      };
      state.results.push(result);
      targetId = result.id;
      message =
        "Results proposed. An independent publisher must approve this exact version.";
      break;
    }
    case "results.approve":
    case "results.publish": {
      const result = state.results.find((r) => r.id === command.resultId);
      ensure(result, "Result set not found.", 404);
      const event = eventById(state, user, result.eventId);
      eventId = event.id;
      targetId = result.id;
      ensure(event.status === "published", "This event is read-only.", 409);
      ensure(
        hasRole(state, user, eventId, "publisher"),
        "Results publisher access is required.",
        403,
      );
      ensureUnconflicted(state, user, eventId);
      ensure(
        !result.publishedAt,
        "This result version is already published.",
        409,
      );
      ensure(
        result.version ===
          Math.max(
            ...state.results
              .filter((r) => r.eventId === eventId)
              .map((r) => r.version),
          ),
        "A newer result proposal exists.",
        409,
      );
      ensureCoverage(state, event);
      ensure(
        result.evidenceHash === competitionHash(state, eventId),
        "Competition evidence changed. Create a new proposal and obtain fresh approval.",
        409,
      );
      if (command.type === "results.approve") {
        ensure(
          result.createdBy !== user.id,
          "The proposer cannot approve their own results.",
          403,
        );
        result.approvedBy = user.id;
        message =
          "Exact result version approved. It remains private until publication.";
      } else {
        const approver = state.users.find(
          (u) => u.id === result.approvedBy && u.active,
        );
        ensure(
          approver && hasRole(state, approver, eventId, "publisher"),
          "A current authorized approval is required.",
          409,
        );
        ensureUnconflicted(state, approver, eventId);
        ensure(
          now >= result.embargoAt,
          "Results are still under embargo.",
          409,
        );
        result.publishedAt = now;
        notify(
          state,
          state.registrations
            .filter((r) => r.eventId === eventId && r.status === "confirmed")
            .map((r) => r.userId),
          eventId,
          "The approved event results are now published.",
          `/events/${eventId}/results`,
          now,
        );
        message = "Approved results published.";
      }
      break;
    }
    case "idea.save": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      requireWindow(event, "building", now);
      ensure(
        registered(state, user.id, eventId),
        "Confirmed registration is required.",
        403,
      );
      if (command.ideaId) {
        const idea = state.ideas.find(
          (i) =>
            i.id === command.ideaId &&
            i.eventId === eventId &&
            i.userId === user.id,
        );
        ensure(idea, "Idea not found.", 404);
        checkVersion(idea.version, command.version);
        Object.assign(idea, {
          title: command.title,
          description: command.description,
          tags: command.tags,
          version: idea.version + 1,
        });
        targetId = idea.id;
      } else {
        ensure(command.version === 0, "New ideas start at version zero.");
        targetId = randomUUID();
        state.ideas.push({
          id: targetId,
          eventId,
          userId,
          version: 1,
          title: command.title,
          description: command.description,
          tags: command.tags,
        });
      }
      message =
        "Idea shared. Ideas are not judged until an owner creates and submits a project.";
      break;
    }
    case "social.toggle": {
      const event = communityTarget(state, user, command.targetId);
      eventId = event.id;
      targetId = command.targetId;
      state.reactions = state.reactions.filter(
        (r) =>
          !(
            r.targetId === command.targetId &&
            r.userId === user.id &&
            r.kind === command.kind
          ),
      );
      if (command.enabled)
        state.reactions.push({ targetId, userId, kind: command.kind });
      break;
    }
    case "comment.add": {
      const event = communityTarget(state, user, command.targetId);
      eventId = event.id;
      targetId = randomUUID();
      state.comments.push({
        id: targetId,
        eventId,
        targetId: command.targetId,
        userId,
        text: command.text,
        at: now,
        hidden: false,
      });
      message = "Comment posted.";
      break;
    }
    case "comment.moderate": {
      const comment = state.comments.find((c) => c.id === command.commentId);
      ensure(comment, "Comment not found.", 404);
      eventId = comment.eventId;
      targetId = comment.id;
      const event = eventById(state, user, eventId);
      ensure(
        comment.userId === user.id || organizer(state, user, event.id),
        "Comment author or organizer access is required.",
        403,
      );
      comment.hidden = true;
      message = "Comment removed from community views.";
      break;
    }
    case "session.save": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      ensure(
        organizer(state, user, event.id) && event.status !== "archived",
        "Event organizer access to a non-archived event is required.",
        403,
      );
      ensure(
        command.startsAt < command.endsAt,
        "The session must end after it starts.",
      );
      const previous = command.sessionId
        ? state.sessions.find(
            (s) => s.id === command.sessionId && s.eventId === event.id,
          )
        : undefined;
      ensure(!command.sessionId || previous, "Session not found.", 404);
      checkVersion(previous?.version ?? 0, command.version);
      ensure(
        command.capacity >=
          state.rsvps.filter(
            (r) => r.sessionId === previous?.id && r.status === "confirmed",
          ).length,
        "Capacity cannot be lower than confirmed RSVPs.",
      );
      const data = {
        id: previous?.id ?? randomUUID(),
        eventId,
        version: (previous?.version ?? 0) + 1,
        title: command.title,
        description: command.description,
        startsAt: command.startsAt,
        endsAt: command.endsAt,
        location: command.location,
        url: command.url,
        capacity: command.capacity,
        cancelled: command.cancelled,
      };
      if (previous) Object.assign(previous, data);
      else state.sessions.push(data);
      targetId = data.id;
      notify(
        state,
        state.rsvps
          .filter((r) => r.sessionId === targetId)
          .map((r) => r.userId),
        eventId,
        "A session you booked has changed. Check the schedule.",
        `/events/${eventId}/schedule`,
        now,
      );
      break;
    }
    case "session.rsvp": {
      const session = state.sessions.find((s) => s.id === command.sessionId);
      ensure(session, "Session not found.", 404);
      const event = eventById(state, user, session.eventId);
      eventId = event.id;
      targetId = session.id;
      ensure(
        event.status === "published" &&
          !session.cancelled &&
          now < session.startsAt,
        "This session is closed for bookings.",
        409,
      );
      ensure(
        registered(state, user.id, eventId),
        "A confirmed registration is required.",
        403,
      );
      const existing = state.rsvps.find(
        (r) => r.userId === user.id && r.sessionId === session.id,
      );
      if (command.attending && !existing) {
        const count = state.rsvps.filter(
          (r) => r.sessionId === session.id && r.status === "confirmed",
        ).length;
        const status = count < session.capacity ? "confirmed" : "waitlisted";
        state.rsvps.push({ sessionId: session.id, userId, status, at: now });
        message = `RSVP ${status}.`;
      } else if (!command.attending && existing) {
        state.rsvps = state.rsvps.filter((r) => r !== existing);
        message = "RSVP cancelled.";
        if (existing.status === "confirmed") {
          const next = state.rsvps.find(
            (r) =>
              r.sessionId === session.id &&
              r.status === "waitlisted" &&
              registered(state, r.userId, eventId) &&
              state.users.find((u) => u.id === r.userId)?.active,
          );
          if (next) {
            next.status = "confirmed";
            notify(
              state,
              [next.userId],
              eventId,
              "Your waitlisted session now has a confirmed place.",
              `/events/${eventId}/schedule`,
              now,
            );
          }
        }
      }
      break;
    }
    case "survey.save": {
      const event = eventById(state, user, command.eventId);
      eventId = event.id;
      ensure(
        organizer(state, user, event.id) && event.status !== "archived",
        "Event organizer access is required.",
        403,
      );
      const previous = command.surveyId
        ? state.surveys.find(
            (s) => s.id === command.surveyId && s.eventId === eventId,
          )
        : undefined;
      ensure(!command.surveyId || previous, "Survey not found.", 404);
      checkVersion(previous?.version ?? 0, command.version);
      ensure(
        !previous || !state.responses.some((r) => r.surveyId === previous.id),
        "A survey with responses is locked. Create a new survey.",
        409,
      );
      const data = {
        id: previous?.id ?? randomUUID(),
        eventId,
        version: (previous?.version ?? 0) + 1,
        title: command.title,
        questions: command.questions,
        closesAt: command.closesAt,
        published: command.published,
      };
      if (previous) Object.assign(previous, data);
      else state.surveys.push(data);
      targetId = data.id;
      break;
    }
    case "survey.respond": {
      const survey = state.surveys.find(
        (s) => s.id === command.surveyId && s.published,
      );
      ensure(survey, "Survey not found.", 404);
      const event = eventById(state, user, survey.eventId);
      eventId = event.id;
      targetId = survey.id;
      ensure(
        registered(state, user.id, eventId),
        "A confirmed registration is required.",
        403,
      );
      ensure(
        event.status === "published" && now < survey.closesAt,
        "This survey is closed.",
        409,
      );
      checkVersion(survey.version, command.version);
      validateAnswers(survey.questions, command.answers, true);
      ensure(
        !state.responses.some(
          (r) => r.surveyId === survey.id && r.userId === user.id,
        ),
        "You already submitted this survey.",
        409,
      );
      state.responses.push({
        surveyId: survey.id,
        userId,
        version: survey.version,
        answers: command.answers,
        at: now,
      });
      message = "Identified survey response submitted.";
      break;
    }
    case "notification.read": {
      const notification = state.notifications.find(
        (n) => n.id === command.notificationId && n.userId === user.id,
      );
      ensure(notification, "Notification not found.", 404);
      notification.read = true;
      targetId = notification.id;
      eventId = notification.eventId;
      break;
    }
    default: {
      const exhaustive: never = command;
      throw new Error(`Unsupported command: ${exhaustive}`);
    }
  }
  const result = { id: targetId, message };
  audit(state, user.id, command.type, eventId, targetId, reason, now);
  state.operations.push({ key, actor: user.id, digest, result, at: now });
  return result;
}

export function viewFor(state: State, userId: string | null) {
  const user = userId ? activeUser(state, userId) : null;
  const events = state.events.filter((e) => canSeeEvent(state, user, e));
  const adminEvents = new Set(
    events.filter((e) => user && organizer(state, user, e.id)).map((e) => e.id),
  );
  const chairEvents = new Set(
    events.filter((e) => user && chair(state, user, e.id)).map((e) => e.id),
  );
  const publisherEvents = new Set(
    events
      .filter((e) => user && hasRole(state, user, e.id, "publisher"))
      .map((e) => e.id),
  );
  const communityEvents = new Set(
    events.filter((e) => eventCommunity(state, user, e)).map((e) => e.id),
  );
  const eventIds = new Set(events.map((e) => e.id));
  const projects = user
    ? state.projects
        .filter(
          (p) =>
            eventIds.has(p.eventId) &&
            !p.deleted &&
            (member(p, user.id) ||
              (p.published && communityEvents.has(p.eventId))),
        )
        .map((p) => ({
          id: p.id,
          eventId: p.eventId,
          version: p.version,
          content: member(p, user.id)
            ? p.content
            : (p.published as NonNullable<Project["published"]>),
          published: !!p.published,
          members: p.members,
          recruiting: p.recruiting,
          sourceIdeaId: p.sourceIdeaId,
          officialSnapshotId: p.officialSnapshotId,
          canEdit: owner(p, user.id) && registered(state, user.id, p.eventId),
          isMember: member(p, user.id),
          readiness: owner(p, user.id)
            ? readiness(state, p, eventById(state, user, p.eventId))
            : [],
        }))
    : [];
  const assignments = user
    ? state.assignments.filter(
        (a) =>
          eventIds.has(a.eventId) &&
          (chairEvents.has(a.eventId) ||
            (a.judgeId === user.id &&
              hasRole(state, user, a.eventId, "judge"))),
      )
    : [];
  const snapshots = state.snapshots.filter(
    (s) =>
      eventIds.has(s.eventId) &&
      user &&
      (chairEvents.has(s.eventId) ||
        publisherEvents.has(s.eventId) ||
        state.projects.some(
          (p) => p.id === s.projectId && member(p, user.id),
        ) ||
        assignments.some(
          (a) =>
            a.snapshotId === s.id &&
            a.judgeId === user.id &&
            validAssignment(state, a),
        )),
  );
  const publishedResults = events.flatMap((e) => {
    const result = state.results
      .filter((r) => r.eventId === e.id && r.publishedAt)
      .at(-1);
    return result
      ? [
          {
            id: result.id,
            eventId: e.id,
            version: result.version,
            publishedAt: result.publishedAt,
            reason: result.reason,
            placements: result.placements.map((p) => ({
              ...p,
              title:
                state.snapshots.find((s) => s.id === p.snapshotId)?.content
                  .title ?? "Submission",
            })),
          },
        ]
      : [];
  });
  const projectIds = new Set(
    projects.filter((p) => p.published).map((p) => p.id),
  );
  const ideas = state.ideas.filter((i) => communityEvents.has(i.eventId));
  const targetIds = new Set([...projectIds, ...ideas.map((i) => i.id)]);
  const neededUsers = new Set([
    ...projects.flatMap((p) => p.members.map((m) => m.userId)),
    ...ideas.map((i) => i.userId),
  ]);
  return {
    revision: state.revision,
    user,
    events: events.map((e) => ({
      ...e,
      invitedUserIds: adminEvents.has(e.id) ? e.invitedUserIds : [],
    })),
    roles: state.roles.filter(
      (r) =>
        eventIds.has(r.eventId) &&
        (user?.admin ||
          adminEvents.has(r.eventId) ||
          r.userId === user?.id ||
          (chairEvents.has(r.eventId) && r.role === "judge")),
    ),
    users: state.users
      .filter(
        (u) =>
          u.id === user?.id ||
          user?.admin ||
          (u.active &&
            state.registrations.some(
              (r) =>
                r.userId === u.id &&
                r.status === "confirmed" &&
                communityEvents.has(r.eventId) &&
                (u.directory || adminEvents.has(r.eventId)),
            )) ||
          neededUsers.has(u.id),
      )
      .map((u) => ({
        id: u.id,
        name: u.name,
        skills: u.directory ? u.skills : "",
        interests: u.directory ? u.interests : "",
        bio: u.directory ? u.bio : "",
        directory: u.directory,
        active: u.active,
      })),
    registrations: state.registrations.filter(
      (r) =>
        eventIds.has(r.eventId) &&
        (r.userId === user?.id || adminEvents.has(r.eventId)),
    ),
    directory: state.registrations
      .filter(
        (r) =>
          r.status === "confirmed" &&
          communityEvents.has(r.eventId) &&
          state.users.some((u) => u.id === r.userId && u.active && u.directory),
      )
      .map((r) => ({
        userId: r.userId,
        eventId: r.eventId,
        modes: r.modes,
        invitations: r.invitations,
        venue: r.venue,
      })),
    projects,
    snapshots,
    assets: state.assets.filter(
      (a) =>
        projects.some(
          (p) =>
            (p.id === a.projectId && p.canEdit) ||
            p.content.assetIds.includes(a.id),
        ) || snapshots.some((s) => s.assets.some((v) => v.id === a.id)),
    ),
    relationships: state.relationships.filter(
      (r) =>
        user &&
        eventIds.has(
          state.projects.find((p) => p.id === r.projectId)?.eventId ?? "",
        ) &&
        (r.userId === user.id ||
          state.projects.some(
            (p) => p.id === r.projectId && owner(p, user.id),
          )),
    ),
    assignments,
    standings: events
      .filter((e) => chairEvents.has(e.id) || publisherEvents.has(e.id))
      .map((e) => ({ eventId: e.id, entries: standings(state, e.id) })),
    proposals: state.results.filter(
      (r) =>
        eventIds.has(r.eventId) &&
        (chairEvents.has(r.eventId) || publisherEvents.has(r.eventId)),
    ),
    publishedResults,
    ideas,
    comments: state.comments.filter(
      (c) => targetIds.has(c.targetId) && !c.hidden,
    ),
    reactions: state.reactions.filter(
      (r) =>
        targetIds.has(r.targetId) &&
        (r.kind === "like" || r.userId === user?.id),
    ),
    sessions: state.sessions
      .filter((s) => eventIds.has(s.eventId))
      .map((s) => ({
        ...s,
        url: communityEvents.has(s.eventId) ? s.url : "",
        confirmed: state.rsvps.filter(
          (r) => r.sessionId === s.id && r.status === "confirmed",
        ).length,
        waiting: state.rsvps.filter(
          (r) => r.sessionId === s.id && r.status === "waitlisted",
        ).length,
      })),
    rsvps: state.rsvps.filter(
      (r) =>
        r.userId === user?.id &&
        state.sessions.some(
          (s) => s.id === r.sessionId && eventIds.has(s.eventId),
        ),
    ),
    surveys: state.surveys.filter(
      (s) =>
        communityEvents.has(s.eventId) &&
        (s.published || adminEvents.has(s.eventId)),
    ),
    responses: state.responses.filter((r) =>
      state.surveys.some(
        (s) =>
          s.id === r.surveyId &&
          eventIds.has(s.eventId) &&
          (r.userId === user?.id || adminEvents.has(s.eventId)),
      ),
    ),
    notifications: state.notifications
      .filter(
        (n) => n.userId === user?.id && (!n.eventId || eventIds.has(n.eventId)),
      )
      .slice(-100)
      .reverse(),
    audit: state.audit
      .filter(
        (a) =>
          (user?.admin ||
            adminEvents.has(a.eventId) ||
            chairEvents.has(a.eventId)) &&
          (!a.action.startsWith("judge.") || chairEvents.has(a.eventId)),
      )
      .slice(-200)
      .reverse(),
    demo: demoView(state, user?.id),
  };
}
// The installed demo package describes itself, so the app needs no build-time
// knowledge of its events or personas and shows nothing once it is removed.
function demoView(state: State, userId?: string) {
  const install = state.demoFixtureInstall;
  if (!install?.tour) return null;
  const ids = new Set(install.ids);
  const persona = install.tour.personas.find((p) => p.userId === userId);
  return {
    eventIds: state.events.filter((e) => ids.has(e.id)).map((e) => e.id),
    personas: install.tour.personas.map(({ userId, name, role, blurb }) => ({
      userId,
      name,
      role,
      blurb,
    })),
    persona: persona && ids.has(persona.userId) ? persona : null,
  };
}
export type PlatformView = ReturnType<typeof viewFor>;
