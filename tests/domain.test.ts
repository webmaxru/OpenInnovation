import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { commandSchema } from "../src/lib/commands";
import {
  hash,
  isOpen,
  reviewTotal,
  standings,
  validateAnswers,
  viewFor,
} from "../src/lib/domain";
import { calendarText, csvCell, foldCalendarLine } from "../src/lib/exports";
import {
  act,
  content,
  fixture,
  JUDGING,
  NOW,
  project,
  register,
  reviewed,
  submitted,
} from "./fixtures";

test("private workspaces are absent from visitor, unrelated participant, judge and organizer views", () => {
  const s = fixture();
  const id = project(s);
  for (const user of [null, "local-member", "local-judge", "local-admin"])
    assert.equal(viewFor(s, user).projects.length, 0);
  assert.equal(viewFor(s, "local-owner").projects[0].id, id);
  act(s, "local-owner", { type: "project.publish", projectId: id, version: 1 });
  assert.equal(viewFor(s, "local-member").projects.length, 0);
  register(s, "local-member");
  assert.equal(viewFor(s, "local-member").projects.length, 1);
});
test("invitation event and draft event are hidden through all projections", () => {
  const s = fixture();
  s.events[0].visibility = "invitation";
  s.events[0].invitedUserIds = ["local-owner"];
  assert.equal(viewFor(s, "local-member").events.length, 0);
  assert.equal(viewFor(s, null).events.length, 0);
  assert.equal(viewFor(s, "local-owner").events.length, 1);
  s.events[0].status = "draft";
  assert.equal(viewFor(s, "local-owner").events.length, 0);
});
test("registration cannot grant privileged roles or create an event", () => {
  const s = fixture();
  register(s, "local-owner");
  assert.throws(
    () =>
      act(s, "local-owner", {
        type: "role.set",
        eventId: "demo-event",
        userId: "local-owner",
        role: "chair",
        enabled: true,
        reason: "Self promotion attempt",
      }),
    /administrator/,
  );
  assert.throws(
    () => act(s, "local-owner", { type: "event.create", data: s.events[0] }),
    /administrator/,
  );
});
test("last-place registration is allocated once, retry is idempotent and cancellation promotes one", () => {
  const s = fixture();
  s.events[0].capacity = 1;
  const key = randomUUID();
  const command = {
    type: "registration.save" as const,
    eventId: "demo-event",
    version: 0,
    modes: ["participant" as const],
    invitations: true,
    venue: "Online",
    answers: {},
    confirm: true,
    consent: true,
    policyVersion: 1,
  };
  const result = act(s, "local-owner", command, NOW, key);
  assert.deepEqual(act(s, "local-owner", command, NOW, key), result);
  register(s, "local-member");
  assert.deepEqual(
    s.registrations.map((r) => r.status),
    ["confirmed", "waitlisted"],
  );
  act(s, "local-owner", {
    type: "registration.withdraw",
    eventId: "demo-event",
  });
  assert.equal(s.registrations[1].status, "confirmed");
  assert.equal(s.registrations.length, 2);
});
test("registration drafts do not count as confirmed or accept missing required consent", () => {
  const s = fixture();
  const command = {
    type: "registration.save" as const,
    eventId: "demo-event",
    version: 0,
    modes: ["advisor" as const],
    invitations: false,
    venue: "Online",
    answers: {},
    confirm: false,
    consent: false,
    policyVersion: 1,
  };
  act(s, "local-owner", command);
  assert.equal(s.registrations[0].status, "draft");
  assert.throws(
    () => act(s, "local-owner", { ...command, version: 1, confirm: true }),
    /Accept/,
  );
});
test("optimistic editing rejects stale saves without discarding newer work", () => {
  const s = fixture();
  const id = project(s);
  act(s, "local-owner", {
    type: "project.save",
    projectId: id,
    version: 1,
    data: { ...content, title: "First accepted edit" },
    recruiting: false,
  });
  assert.throws(
    () =>
      act(s, "local-owner", {
        type: "project.save",
        projectId: id,
        version: 1,
        data: { ...content, title: "Lost update" },
        recruiting: false,
      }),
    /reconcile/,
  );
  assert.equal(s.projects[0].content.title, "First accepted edit");
});
test("live edits leave published content and official snapshot unchanged", () => {
  const s = fixture();
  const { projectId, snapshotId } = submitted(s);
  const original = structuredClone(s.snapshots[0]);
  act(s, "local-owner", { type: "project.publish", projectId, version: 1 });
  act(s, "local-owner", {
    type: "project.save",
    projectId,
    version: 2,
    data: {
      ...content,
      description:
        "New private draft content, not yet republished or resubmitted.",
    },
    recruiting: false,
  });
  assert.equal(s.projects[0].published?.description, content.description);
  assert.deepEqual(s.snapshots[0], original);
  assert.equal(s.snapshots[0].id, snapshotId);
  const { hash: digest, ...payload } = s.snapshots[0];
  assert.equal(hash(payload), digest);
});
test("submission closes exclusively and lost response retry after cutoff returns original receipt", () => {
  const s = fixture();
  const id = project(s);
  const key = randomUUID();
  const close = s.events[0].windows.submission.closesAt;
  const cmd = {
    type: "submission.submit" as const,
    projectId: id,
    version: 1,
    policyVersion: 1,
  };
  const before = new Date(Date.parse(close) - 1).toISOString();
  const receipt = act(s, "local-owner", cmd, before, key);
  assert.deepEqual(act(s, "local-owner", cmd, JUDGING, key), receipt);
  assert.throws(() => act(s, "local-owner", cmd, close), /closed/);
  assert.throws(
    () => act(s, "local-owner", { ...cmd, version: 2 }, JUDGING, key),
    /different data/,
  );
  assert.equal(s.snapshots.length, 1);
  assert.equal(isOpen(s.events[0].windows.submission, close), false);
});
test("readiness validates processed media, transcript, registration and question schema", () => {
  const s = fixture();
  const id = project(s);
  s.events[0].requireCover = true;
  assert.throws(
    () =>
      act(s, "local-owner", {
        type: "submission.submit",
        projectId: id,
        version: 1,
        policyVersion: 1,
      }),
    /cover/,
  );
  s.events[0].requireCover = false;
  s.events[0].projectQuestions.push({
    id: "outcome",
    label: "Expected outcome",
    kind: "text",
    required: true,
    options: [],
  });
  assert.throws(
    () =>
      act(s, "local-owner", {
        type: "submission.submit",
        projectId: id,
        version: 1,
        policyVersion: 1,
      }),
    /Expected outcome/,
  );
});
test("resubmit appends numbered snapshots; withdraw preserves history", () => {
  const s = fixture();
  const { projectId, snapshotId } = submitted(s);
  const next = act(s, "local-owner", {
    type: "submission.submit",
    projectId,
    version: 1,
    policyVersion: 1,
  });
  assert.notEqual(next.id, snapshotId);
  assert.equal(s.snapshots[1].number, 2);
  act(s, "local-owner", {
    type: "submission.withdraw",
    projectId,
    reason: "Withdraw to correct the evidence",
  });
  assert.equal(s.projects[0].officialSnapshotId, null);
  assert.equal(s.snapshots.length, 2);
});
test("team invitations require recipient consent and cannot be replayed after withdrawal", () => {
  const s = fixture();
  const id = project(s);
  register(s, "local-member");
  const invite = act(s, "local-owner", {
    type: "team.invite",
    projectId: id,
    userId: "local-member",
    role: "member",
  });
  assert.equal(s.projects[0].members.length, 1);
  assert.throws(
    () =>
      act(s, "local-owner", {
        type: "team.respond",
        relationshipId: invite.id,
        decision: "accept",
      }),
    /cannot respond/,
  );
  act(s, "local-owner", {
    type: "team.respond",
    relationshipId: invite.id,
    decision: "withdraw",
  });
  assert.throws(
    () =>
      act(s, "local-member", {
        type: "team.respond",
        relationshipId: invite.id,
        decision: "accept",
      }),
    /no longer pending/,
  );
});
test("accepting team membership enforces capacity, one membership and last-owner protection", () => {
  const s = fixture();
  const id = project(s);
  register(s, "local-member");
  const invite = act(s, "local-owner", {
    type: "team.invite",
    projectId: id,
    userId: "local-member",
    role: "member",
  });
  act(s, "local-member", {
    type: "team.respond",
    relationshipId: invite.id,
    decision: "accept",
  });
  assert.equal(s.projects[0].members.length, 2);
  assert.throws(
    () =>
      act(s, "local-owner", {
        type: "team.member",
        projectId: id,
        version: 2,
        userId: "local-owner",
        role: "remove",
      }),
    /last owner/,
  );
  assert.throws(
    () =>
      act(s, "local-owner", {
        type: "registration.withdraw",
        eventId: "demo-event",
      }),
    /ownership/,
  );
  act(s, "local-owner", {
    type: "team.member",
    projectId: id,
    version: 2,
    userId: "local-member",
    role: "owner",
  });
  act(s, "local-owner", {
    type: "team.member",
    projectId: id,
    version: 3,
    userId: "local-owner",
    role: "remove",
  });
  assert.equal(s.projects[0].members[0].userId, "local-member");
});
test("unassigned judges cannot see official snapshots; assigned judges see no private workspace", () => {
  const s = fixture();
  const { snapshotId } = submitted(s);
  assert.equal(viewFor(s, "local-judge").snapshots.length, 0);
  act(
    s,
    "local-admin",
    {
      type: "judge.assign",
      eventId: "demo-event",
      snapshotId,
      judgeId: "local-judge",
    },
    JUDGING,
  );
  assert.equal(viewFor(s, "local-judge").snapshots.length, 1);
  assert.equal(viewFor(s, "local-judge").projects.length, 0);
  assert.equal(viewFor(s, "local-owner").assignments.length, 0);
});
test("judge self-review is rejected, even with a valid role", () => {
  const s = fixture();
  const { snapshotId } = submitted(s);
  s.roles.push({ eventId: "demo-event", userId: "local-owner", role: "judge" });
  assert.throws(
    () =>
      act(
        s,
        "local-admin",
        {
          type: "judge.assign",
          eventId: "demo-event",
          snapshotId,
          judgeId: "local-owner",
        },
        JUDGING,
      ),
    /own submission/,
  );
});
test("complete review scores use the specified weighted formula; finalized reviews are immutable", () => {
  const s = fixture();
  const { assignmentId } = reviewed(s);
  assert.equal(reviewTotal(s.assignments[0]), 71.25);
  assert.equal(standings(s, "demo-event")[0].score, 71.25);
  assert.throws(
    () =>
      act(
        s,
        "local-judge",
        {
          type: "judge.review",
          assignmentId,
          version: 2,
          scores: {},
          feedback: "Change already finalized scores",
          note: "",
          finalize: false,
        },
        JUDGING,
      ),
    /reopened/,
  );
});
test("missing scores block finalization but permit draft saves", () => {
  const s = fixture();
  const { snapshotId } = submitted(s);
  const a = act(
    s,
    "local-admin",
    {
      type: "judge.assign",
      eventId: "demo-event",
      snapshotId,
      judgeId: "local-judge",
    },
    JUDGING,
  );
  const cmd = {
    type: "judge.review" as const,
    assignmentId: a.id,
    version: 1,
    scores: { problem: 5 },
    feedback: "A useful rationale for partial work",
    note: "",
    finalize: true,
  };
  assert.throws(() => act(s, "local-judge", cmd, JUDGING), /every criterion/);
  act(s, "local-judge", { ...cmd, finalize: false }, JUDGING);
  assert.equal(standings(s, "demo-event")[0].score, null);
});
test("conflict removes snapshot access and excludes a finalized score from quorum", () => {
  const s = fixture();
  const { assignmentId } = reviewed(s);
  act(
    s,
    "local-judge",
    {
      type: "judge.conflict",
      assignmentId,
      reason: "A previously unknown collaboration creates a conflict",
    },
    JUDGING,
  );
  assert.equal(viewFor(s, "local-judge").snapshots.length, 0);
  assert.equal(standings(s, "demo-event")[0].reviews, 0);
  assert.equal(standings(s, "demo-event")[0].score, null);
});
test("rubric and quorum lock after judging starts", () => {
  const s = fixture();
  reviewed(s);
  const data = { ...s.events[0], quorum: 2 };
  assert.throws(
    () =>
      act(
        s,
        "local-admin",
        {
          type: "event.save",
          eventId: "demo-event",
          version: 1,
          data,
          reason: "Increase after seeing the scores",
        },
        JUDGING,
      ),
    /locked/,
  );
});
test("role revocation immediately removes evidence and score validity", () => {
  const s = fixture();
  reviewed(s);
  act(
    s,
    "local-admin",
    {
      type: "role.set",
      eventId: "demo-event",
      userId: "local-judge",
      role: "judge",
      enabled: false,
      reason: "Judge no longer authorized",
    },
    JUDGING,
  );
  assert.equal(viewFor(s, "local-judge").snapshots.length, 0);
  assert.equal(viewFor(s, "local-judge").assignments.length, 0);
  assert.equal(standings(s, "demo-event")[0].reviews, 0);
});
test("result publication requires quorum, independent approval, unchanged evidence and elapsed embargo", () => {
  const s = fixture();
  const { snapshotId, assignmentId } = reviewed(s);
  const proposal = act(
    s,
    "local-admin",
    {
      type: "results.propose",
      eventId: "demo-event",
      placements: [{ snapshotId, award: "Community impact", place: 1 }],
      reason: "Highest quality evidence against the published rubric.",
      embargoAt: "2026-12-24T12:00:00.000Z",
    },
    JUDGING,
  );
  assert.equal(viewFor(s, "local-owner").proposals.length, 0);
  assert.equal(viewFor(s, null).publishedResults.length, 0);
  assert.throws(
    () =>
      act(
        s,
        "local-publisher",
        { type: "results.publish", resultId: proposal.id },
        JUDGING,
      ),
    /approval/,
  );
  act(
    s,
    "local-publisher",
    { type: "results.approve", resultId: proposal.id },
    JUDGING,
  );
  assert.throws(
    () =>
      act(
        s,
        "local-publisher",
        { type: "results.publish", resultId: proposal.id },
        JUDGING,
      ),
    /embargo/,
  );
  act(
    s,
    "local-admin",
    {
      type: "judge.moderate",
      assignmentId,
      action: "reopen",
      reason: "Please clarify the feasibility evidence",
    },
    JUDGING,
  );
  assert.throws(
    () =>
      act(
        s,
        "local-publisher",
        { type: "results.publish", resultId: proposal.id },
        "2026-12-25T12:00:00.000Z",
      ),
    /quorum/,
  );
});
test("approved publication reveals only awards, never private score/feedback details", () => {
  const s = fixture();
  const { snapshotId } = reviewed(s);
  const p = act(
    s,
    "local-admin",
    {
      type: "results.propose",
      eventId: "demo-event",
      placements: [{ snapshotId, award: "Impact award", place: 1 }],
      reason: "Award supported by the independent evidence reviews.",
      embargoAt: NOW,
    },
    JUDGING,
  );
  act(
    s,
    "local-publisher",
    { type: "results.approve", resultId: p.id },
    JUDGING,
  );
  act(
    s,
    "local-publisher",
    { type: "results.publish", resultId: p.id },
    JUDGING,
  );
  const publicView = viewFor(s, null);
  assert.equal(
    publicView.publishedResults[0].placements[0].title,
    content.title,
  );
  assert.equal(publicView.assignments.length, 0);
  assert.equal(publicView.snapshots.length, 0);
  assert.equal(publicView.proposals.length, 0);
});
test("own-project award recommendation and self-approval are forbidden", () => {
  const s = fixture();
  const { snapshotId } = reviewed(s);
  s.roles.push({ eventId: "demo-event", userId: "local-owner", role: "chair" });
  const cmd = {
    type: "results.propose" as const,
    eventId: "demo-event",
    placements: [{ snapshotId, award: "Award", place: 1 }],
    reason: "An independent justification for the award",
    embargoAt: NOW,
  };
  assert.throws(() => act(s, "local-owner", cmd, JUDGING), /Recuse/);
  const p = act(s, "local-admin", cmd, JUDGING);
  s.roles.push({
    eventId: "demo-event",
    userId: "local-admin",
    role: "publisher",
  });
  assert.throws(
    () =>
      act(
        s,
        "local-admin",
        { type: "results.approve", resultId: p.id },
        JUDGING,
      ),
    /own results/,
  );
});
test("ideas convert with attribution but no other person's membership or social state", () => {
  const s = fixture();
  register(s, "local-owner");
  register(s, "local-member");
  const idea = act(s, "local-owner", {
    type: "idea.save",
    eventId: "demo-event",
    version: 0,
    title: "A helpful idea",
    description: "An opportunity for neighbors",
    tags: [],
  });
  act(s, "local-member", {
    type: "project.create",
    eventId: "demo-event",
    data: content,
    sourceIdeaId: idea.id,
  });
  assert.equal(s.projects[0].sourceIdeaId, idea.id);
  assert.deepEqual(s.projects[0].members, [
    { userId: "local-member", role: "owner" },
  ]);
  assert.equal(s.ideas.length, 1);
  assert.equal(s.snapshots.length, 0);
});
test("likes are idempotent, bookmarks private, and moderation removes comments from all projections", () => {
  const s = fixture();
  const id = project(s);
  register(s, "local-member");
  act(s, "local-owner", { type: "project.publish", projectId: id, version: 1 });
  for (let i = 0; i < 2; i++)
    act(s, "local-member", {
      type: "social.toggle",
      targetId: id,
      kind: "like",
      enabled: true,
    });
  act(s, "local-member", {
    type: "social.toggle",
    targetId: id,
    kind: "bookmark",
    enabled: true,
  });
  assert.equal(viewFor(s, "local-owner").reactions.length, 1);
  assert.equal(viewFor(s, "local-member").reactions.length, 2);
  const c = act(s, "local-member", {
    type: "comment.add",
    targetId: id,
    text: "Useful approach to this problem.",
  });
  act(s, "local-admin", {
    type: "comment.moderate",
    commentId: c.id,
    reason: "Remove during moderation rehearsal",
  });
  assert.equal(viewFor(s, "local-member").comments.length, 0);
});
test("session waitlists promote exactly one eligible person and private joining links stay private", () => {
  const s = fixture();
  register(s, "local-owner");
  register(s, "local-member");
  const session = act(s, "local-admin", {
    type: "session.save",
    eventId: "demo-event",
    version: 0,
    title: "Prototype clinic",
    description: "",
    startsAt: "2026-12-09T12:00:00.000Z",
    endsAt: "2026-12-09T13:00:00.000Z",
    location: "Online",
    url: "https://example.com/private-meeting",
    capacity: 1,
    cancelled: false,
  });
  act(s, "local-owner", {
    type: "session.rsvp",
    sessionId: session.id,
    attending: true,
  });
  act(s, "local-member", {
    type: "session.rsvp",
    sessionId: session.id,
    attending: true,
  });
  assert.deepEqual(
    s.rsvps.map((r) => r.status),
    ["confirmed", "waitlisted"],
  );
  act(s, "local-owner", {
    type: "session.rsvp",
    sessionId: session.id,
    attending: false,
  });
  assert.equal(s.rsvps[0].status, "confirmed");
  assert.equal(s.rsvps.length, 1);
  assert.equal(viewFor(s, null).sessions[0].url, "");
});
test("identified surveys validate required answers, lock after response and do not leak another person's response", () => {
  const s = fixture();
  register(s, "local-owner");
  register(s, "local-member");
  const survey = act(s, "local-admin", {
    type: "survey.save",
    eventId: "demo-event",
    version: 0,
    title: "Event feedback",
    questions: [
      {
        id: "useful",
        label: "Was it useful?",
        kind: "select",
        required: true,
        options: ["Yes", "No"],
      },
    ],
    closesAt: JUDGING,
    published: true,
  });
  assert.throws(
    () =>
      act(s, "local-owner", {
        type: "survey.respond",
        surveyId: survey.id,
        version: 1,
        answers: {},
      }),
    /Was it useful/,
  );
  act(s, "local-owner", {
    type: "survey.respond",
    surveyId: survey.id,
    version: 1,
    answers: { useful: "Yes" },
  });
  assert.equal(viewFor(s, "local-member").responses.length, 0);
  assert.equal(viewFor(s, "local-admin").responses.length, 1);
  assert.throws(
    () =>
      act(s, "local-admin", {
        type: "survey.save",
        eventId: "demo-event",
        surveyId: survey.id,
        version: 1,
        title: "Changed",
        questions: [],
        closesAt: JUDGING,
        published: true,
      }),
    /locked/,
  );
});
test("event cloning never copies participants, grants, scores, submissions or invitations", () => {
  const s = fixture();
  reviewed(s);
  const clone = act(
    s,
    "local-admin",
    { type: "event.clone", eventId: "demo-event", title: "Next event" },
    JUDGING,
  );
  assert.equal(s.events.find((e) => e.id === clone.id)?.status, "draft");
  assert.equal(s.registrations.filter((r) => r.eventId === clone.id).length, 0);
  assert.equal(s.snapshots.filter((r) => r.eventId === clone.id).length, 0);
  assert.equal(s.assignments.filter((r) => r.eventId === clone.id).length, 0);
});
test("invalid inputs and unsafe external URLs are rejected at the command boundary", () => {
  assert.equal(
    commandSchema.safeParse({
      type: "project.create",
      eventId: "demo-event",
      data: { ...content, demoUrl: "javascript:alert(1)" },
    }).success,
    false,
  );
  assert.equal(
    commandSchema.safeParse({
      type: "project.create",
      eventId: "demo-event",
      data: { ...content, title: "" },
    }).success,
    false,
  );
  assert.throws(
    () =>
      validateAnswers(
        [
          {
            id: "pick",
            label: "Pick one",
            kind: "select",
            required: true,
            options: ["A"],
          },
        ],
        { pick: "B" },
        true,
      ),
    /valid option/,
  );
});
test("exports neutralize spreadsheet formulas and calendar injection while preserving Unicode", () => {
  assert.equal(csvCell("=SUM(1,2)"), '"\'=SUM(1,2)"');
  assert.equal(csvCell("  +cmd"), '"\'  +cmd"');
  assert.equal(
    calendarText("x\r\nBEGIN:VEVENT;attack"),
    "x\\nBEGIN:VEVENT\\;attack",
  );
  const folded = foldCalendarLine(`SUMMARY:${"ä".repeat(100)}`);
  for (const line of folded.split("\r\n"))
    assert.ok(Buffer.byteLength(line) <= 75);
  assert.equal(folded.replace(/\r\n /g, ""), `SUMMARY:${"ä".repeat(100)}`);
});
