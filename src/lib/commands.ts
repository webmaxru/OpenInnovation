import { z } from "zod";

const id = z.string().min(1).max(100);
const title = z.string().trim().min(1).max(120);
const text = z.string().trim().max(20000);
const reason = z.string().trim().min(5).max(1000);
const version = z.number().int().min(1);
const instant = z.iso.datetime();
const url = z.union([
  z.literal(""),
  z
    .url()
    .max(2000)
    .refine((v) => /^https:\/\//i.test(v), "Use an HTTPS URL"),
]);
const answers = z.record(
  z.string().max(100),
  z.union([
    z.string().max(10000),
    z.array(z.string().max(250)).max(30),
    z.boolean(),
  ]),
);
const role = z.enum(["organizer", "chair", "judge", "publisher"]);
const question = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_-]{0,49}$/),
  label: title,
  kind: z.enum([
    "text",
    "longtext",
    "select",
    "multiselect",
    "checkbox",
    "url",
  ]),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(250)).max(30),
});
const questions = z
  .array(question)
  .max(30)
  .refine(
    (v) => new Set(v.map((q) => q.id)).size === v.length,
    "Question keys must be unique",
  );
const window = z
  .object({ opensAt: instant, closesAt: instant })
  .refine((v) => v.opensAt < v.closesAt, "Opening must precede closing");
export const eventInput = z
  .object({
    title,
    summary: z.string().trim().min(1).max(500),
    description: text,
    contact: z.string().trim().min(1).max(500),
    timezone: z
      .string()
      .max(80)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }, "Use an IANA timezone"),
    visibility: z.enum(["public", "organization", "invitation"]),
    invitedUserIds: z.array(id).max(1000),
    windows: z.object({
      registration: window,
      building: window,
      submission: window,
      judging: window,
    }),
    capacity: z.number().int().min(1).max(1000),
    teamLimit: z.number().int().min(1).max(50),
    approvalRequired: z.boolean(),
    requireCover: z.boolean(),
    requireVideo: z.boolean(),
    challenges: z
      .array(z.object({ id, title, description: text }))
      .min(1)
      .max(30)
      .refine(
        (v) => new Set(v.map((c) => c.id)).size === v.length,
        "Challenge IDs must be unique",
      ),
    venues: z.array(title).min(1).max(30),
    questions,
    projectQuestions: questions,
    consent: z.string().trim().min(10).max(5000),
    rubric: z
      .array(z.object({ id, title, weight: z.number().int().min(1).max(100) }))
      .min(1)
      .max(15)
      .refine(
        (v) =>
          v.reduce((n, c) => n + c.weight, 0) === 100 &&
          new Set(v.map((c) => c.id)).size === v.length,
        "Unique criteria weights must sum to 100",
      ),
    quorum: z.number().int().min(1).max(10),
  })
  .refine(
    (v) => v.windows.submission.closesAt <= v.windows.judging.opensAt,
    "Judging cannot start before submission closes",
  );
export const projectInput = z.object({
  title,
  summary: z.string().trim().max(280),
  description: text,
  challengeId: z.string().max(100),
  tags: z.array(z.string().trim().min(1).max(40)).max(15),
  repositoryUrl: url,
  demoUrl: url,
  transcript: text,
  assetIds: z.array(id).max(8),
  answers,
});
const eventId = { eventId: id };
const projectId = { projectId: id };
export const commandSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("profile.save"),
    name: title,
    skills: z.string().max(500),
    interests: z.string().max(500),
    bio: z.string().max(2000),
    directory: z.boolean(),
  }),
  z.object({
    type: z.literal("user.access"),
    userId: id,
    active: z.boolean(),
    reason,
  }),
  z.object({ type: z.literal("event.create"), data: eventInput }),
  z.object({
    type: z.literal("event.save"),
    ...eventId,
    version,
    data: eventInput,
    reason,
  }),
  z.object({ type: z.literal("event.publish"), ...eventId, version }),
  z.object({ type: z.literal("event.archive"), ...eventId, version, reason }),
  z.object({ type: z.literal("event.clone"), ...eventId, title }),
  z.object({
    type: z.literal("role.set"),
    ...eventId,
    userId: id,
    role,
    enabled: z.boolean(),
    reason,
  }),
  z.object({
    type: z.literal("registration.save"),
    ...eventId,
    version: z.number().int().min(0),
    modes: z
      .array(z.enum(["participant", "advisor"]))
      .min(1)
      .max(2),
    invitations: z.boolean(),
    venue: title,
    answers,
    confirm: z.boolean(),
    consent: z.boolean(),
    policyVersion: version,
  }),
  z.object({ type: z.literal("registration.withdraw"), ...eventId }),
  z.object({
    type: z.literal("registration.decide"),
    ...eventId,
    userId: id,
    decision: z.enum(["approve", "reject", "suspend", "reinstate"]),
    reason,
  }),
  z.object({
    type: z.literal("project.create"),
    ...eventId,
    data: projectInput,
    sourceIdeaId: id.optional(),
  }),
  z.object({
    type: z.literal("project.save"),
    ...projectId,
    version,
    data: projectInput,
    recruiting: z.boolean(),
  }),
  z.object({ type: z.literal("project.publish"), ...projectId, version }),
  z.object({ type: z.literal("project.delete"), ...projectId, version, title }),
  z.object({
    type: z.literal("team.invite"),
    ...projectId,
    userId: id,
    role: z.enum(["owner", "member"]),
  }),
  z.object({ type: z.literal("team.request"), ...projectId }),
  z.object({
    type: z.literal("team.respond"),
    relationshipId: id,
    decision: z.enum(["accept", "decline", "withdraw"]),
  }),
  z.object({
    type: z.literal("team.member"),
    ...projectId,
    version,
    userId: id,
    role: z.enum(["owner", "member", "remove"]),
  }),
  z.object({
    type: z.literal("submission.submit"),
    ...projectId,
    version,
    policyVersion: version,
  }),
  z.object({ type: z.literal("submission.withdraw"), ...projectId, reason }),
  z.object({ type: z.literal("submission.disqualify"), ...projectId, reason }),
  z.object({
    type: z.literal("judge.assign"),
    ...eventId,
    snapshotId: id,
    judgeId: id,
  }),
  z.object({
    type: z.literal("judge.review"),
    assignmentId: id,
    version,
    scores: z.record(id, z.union([z.number().int().min(1).max(5), z.null()])),
    feedback: z.string().max(5000),
    note: z.string().max(5000),
    finalize: z.boolean(),
  }),
  z.object({ type: z.literal("judge.conflict"), assignmentId: id, reason }),
  z.object({
    type: z.literal("judge.moderate"),
    assignmentId: id,
    action: z.enum(["reopen", "exclude"]),
    reason,
  }),
  z.object({
    type: z.literal("results.propose"),
    ...eventId,
    placements: z
      .array(
        z.object({
          snapshotId: id,
          award: title,
          place: z.number().int().min(1).max(100),
        }),
      )
      .min(1)
      .max(100),
    embargoAt: instant,
    reason,
  }),
  z.object({ type: z.literal("results.approve"), resultId: id }),
  z.object({ type: z.literal("results.publish"), resultId: id }),
  z.object({
    type: z.literal("idea.save"),
    ...eventId,
    ideaId: id.optional(),
    version: z.number().int().min(0),
    title,
    description: text,
    tags: z.array(z.string().max(40)).max(15),
  }),
  z.object({
    type: z.literal("social.toggle"),
    targetId: id,
    kind: z.enum(["like", "bookmark"]),
    enabled: z.boolean(),
  }),
  z.object({
    type: z.literal("comment.add"),
    targetId: id,
    text: z.string().trim().min(1).max(3000),
  }),
  z.object({ type: z.literal("comment.moderate"), commentId: id, reason }),
  z.object({
    type: z.literal("session.save"),
    ...eventId,
    sessionId: id.optional(),
    version: z.number().int().min(0),
    title,
    description: text,
    startsAt: instant,
    endsAt: instant,
    location: title,
    url,
    capacity: z.number().int().min(1).max(1000),
    cancelled: z.boolean(),
  }),
  z.object({
    type: z.literal("session.rsvp"),
    sessionId: id,
    attending: z.boolean(),
  }),
  z.object({
    type: z.literal("survey.save"),
    ...eventId,
    surveyId: id.optional(),
    version: z.number().int().min(0),
    title,
    questions,
    closesAt: instant,
    published: z.boolean(),
  }),
  z.object({
    type: z.literal("survey.respond"),
    surveyId: id,
    version,
    answers,
  }),
  z.object({ type: z.literal("notification.read"), notificationId: id }),
]);
export type Command = z.infer<typeof commandSchema>;
export const requestSchema = z.object({
  key: z.uuid(),
  command: commandSchema,
});
