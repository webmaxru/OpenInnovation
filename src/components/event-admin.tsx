"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { eventInput } from "@/lib/commands";
import { defaultRubric, type Event, type Role } from "@/lib/model";
import { usePlatform } from "./platform-context";
import {
  Action,
  Badge,
  Check,
  checked,
  DateLabel,
  Empty,
  Form,
  field,
  Input,
  instant,
  localDateInput,
  number,
  QuestionBuilder,
  SectionLinks,
  Textarea,
} from "./ui";

export function EventEditor({ event }: { event?: Event }) {
  const { run } = usePlatform();
  const router = useRouter();
  const [challenges, setChallenges] = useState(
    event?.challenges ?? [
      {
        id: "open",
        title: "Open challenge",
        description: "Build something useful for your community.",
      },
    ],
  );
  const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString();
  const windows = event?.windows ?? {
    registration: { opensAt: day(0), closesAt: day(7) },
    building: { opensAt: day(0), closesAt: day(14) },
    submission: { opensAt: day(7), closesAt: day(14) },
    judging: { opensAt: day(14), closesAt: day(21) },
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{event ? "Event configuration" : "Create an event"}</h1>
          <p>
            Set the rules, publish a coherent policy, then run the whole event
            from this workspace.
          </p>
        </div>
        {event && <Badge>Policy v{event.version}</Badge>}
      </div>
      <SectionLinks
        items={[
          ["event-information", "Information"],
          ["event-windows", "Dates"],
          ["event-participation", "Participation"],
          ["event-challenges", "Challenges"],
          ["event-questions", "Questions"],
          ["event-rubric", "Judging rubric"],
        ]}
      />
      <Form
        submit={event ? "Save new policy version" : "Create event draft"}
        onSubmit={async (f) => {
          const data = eventInput.parse({
            title: field(f, "title"),
            summary: field(f, "summary"),
            description: field(f, "description"),
            contact: field(f, "contact"),
            timezone: field(f, "timezone"),
            visibility: field(f, "visibility"),
            invitedUserIds: field(f, "invitedUserIds")
              .split(/[\s,]+/)
              .filter(Boolean),
            windows: Object.fromEntries(
              Object.keys(windows).map((key) => [
                key,
                {
                  opensAt: instant(f, `${key}-open`),
                  closesAt: instant(f, `${key}-close`),
                },
              ]),
            ),
            capacity: number(f, "capacity"),
            teamLimit: number(f, "teamLimit"),
            approvalRequired: checked(f, "approvalRequired"),
            requireCover: checked(f, "requireCover"),
            requireVideo: checked(f, "requireVideo"),
            challenges,
            venues: field(f, "venues")
              .split("\n")
              .map((v) => v.trim())
              .filter(Boolean),
            questions: JSON.parse(field(f, "questions")),
            projectQuestions: JSON.parse(field(f, "projectQuestions")),
            consent: field(f, "consent"),
            rubric: (event?.rubric ?? defaultRubric).map((c) => ({
              ...c,
              title: field(f, `rubric-title-${c.id}`),
              weight: number(f, `rubric-${c.id}`),
            })),
            quorum: number(f, "quorum"),
          });
          const result = await run(
            event
              ? {
                  type: "event.save",
                  eventId: event.id,
                  version: event.version,
                  data,
                  reason: field(f, "reason"),
                }
              : { type: "event.create", data },
          );
          if (!event) router.push(`/events/${result.id}/manage`);
        }}
      >
        <h2 id="event-information">Event information</h2>
        <Input
          name="title"
          label="Event title"
          value={event?.title}
          required
          maxLength={120}
        />
        <Textarea
          name="summary"
          label="Short description"
          value={event?.summary}
          required
          maxLength={500}
          rows={2}
        />
        <Textarea
          name="description"
          label="Full event information"
          value={event?.description}
        />
        <div className="form-grid">
          <Input
            name="contact"
            label="Organizer support contact"
            value={event?.contact}
            required
          />
          <Input
            name="timezone"
            label="Event timezone (IANA)"
            value={event?.timezone ?? "Europe/Helsinki"}
            required
            help="For example Europe/Helsinki, America/New_York or UTC."
          />
        </div>
        <label className="field">
          Event visibility
          <select
            name="visibility"
            defaultValue={event?.visibility ?? "organization"}
          >
            <option value="organization">Organization accounts only</option>
            <option value="public">
              Public information; sign-in required to participate
            </option>
            <option value="invitation">Invited accounts only</option>
          </select>
        </label>
        <Textarea
          name="invitedUserIds"
          label="Invited account IDs (invitation-only events)"
          value={event?.invitedUserIds.join("\n")}
          rows={3}
        />
        <p className="muted">
          Account IDs are shown in the organization directory after the person
          signs in. Invitations do not grant privileged roles.
        </p>
        <h2 id="event-windows">Independent capability windows</h2>
        <p>
          Enter dates in your browser's local time. All deadlines are stored as
          UTC instants and closing times are exclusive. Judging must start after
          submission closes.
        </p>
        {Object.entries(windows).map(([key, value]) => (
          <div className="form-grid" key={key}>
            <Input
              name={`${key}-open`}
              label={`${key} opens`}
              type="datetime-local"
              value={localDateInput(value.opensAt)}
              required
            />
            <Input
              name={`${key}-close`}
              label={`${key} closes`}
              type="datetime-local"
              value={localDateInput(value.closesAt)}
              required
            />
          </div>
        ))}
        <h2 id="event-participation">Participation rules</h2>
        <div className="form-grid">
          <Input
            name="capacity"
            label="Event capacity"
            type="number"
            value={event?.capacity ?? 100}
            required
          />
          <Input
            name="teamLimit"
            label="Maximum team size"
            type="number"
            value={event?.teamLimit ?? 5}
            required
          />
        </div>
        <Check name="approvalRequired" value={event?.approvalRequired}>
          Require organizer approval for registrations
        </Check>
        <Check name="requireCover" value={event?.requireCover}>
          Require a processed cover image before submission
        </Check>
        <Check name="requireVideo" value={event?.requireVideo}>
          Require a processed demo video and transcript before submission
        </Check>
        <Textarea
          name="venues"
          label="Venues (one per line)"
          value={event?.venues.join("\n") ?? "Online"}
          required
          rows={3}
        />
        <Textarea
          name="consent"
          label="Participation & consent policy"
          value={
            event?.consent ??
            "I agree to participate respectfully, follow the event rules and share only material I have the right to use."
          }
          required
          maxLength={5000}
        />
        <h2 id="event-challenges">Challenges</h2>
        {challenges.map((c, i) => (
          <div key={c.id} className="question-row">
            <label className="field">
              Challenge title
              <input
                value={c.title}
                required
                maxLength={120}
                onChange={(e) =>
                  setChallenges(
                    challenges.map((v, n) =>
                      n === i ? { ...v, title: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <label className="field">
              Challenge description
              <textarea
                value={c.description}
                onChange={(e) =>
                  setChallenges(
                    challenges.map((v, n) =>
                      n === i ? { ...v, description: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <button
              type="button"
              className="text-button danger"
              onClick={() =>
                setChallenges(challenges.filter((_, n) => i !== n))
              }
            >
              Remove challenge
            </button>
          </div>
        ))}
        <button
          className="button secondary"
          type="button"
          onClick={() =>
            setChallenges([
              ...challenges,
              { id: crypto.randomUUID(), title: "", description: "" },
            ])
          }
        >
          Add challenge
        </button>
        <h2 id="event-questions">Registration questions</h2>
        <QuestionBuilder name="questions" initial={event?.questions ?? []} />
        <h2>Project submission questions</h2>
        <QuestionBuilder
          name="projectQuestions"
          initial={event?.projectQuestions ?? []}
        />
        <h2 id="event-rubric">Judging rubric</h2>
        <p>
          Weights must add to 100%. Criteria use integer scores from 1 to 5.
          Rubric and quorum lock once assignments begin.
        </p>
        {(event?.rubric ?? defaultRubric).map((c) => (
          <div className="form-grid rubric-editor" key={c.id}>
            <Input
              name={`rubric-title-${c.id}`}
              label="Criterion"
              value={c.title}
              required
              maxLength={120}
            />
            <Input
              name={`rubric-${c.id}`}
              label="Weight (%)"
              type="number"
              value={c.weight}
              required
            />
          </div>
        ))}
        <Input
          name="quorum"
          label="Independent finalized reviews required per entry"
          type="number"
          value={event?.quorum ?? 3}
          required
        />
        {event && (
          <>
            <Input
              name="reason"
              label="Reason for this policy change"
              required
            />
            <p className="alert">
              Confirmed participants will be notified. Existing official
              snapshots keep their original policy version. Eligibility-changing
              edits must follow the event's published rules.
            </p>
          </>
        )}
      </Form>
    </>
  );
}
export function EventAdmin({ event }: { event: Event }) {
  const { data, run } = usePlatform();
  const [editing, setEditing] = useState(false);
  if (!data?.user)
    return (
      <Empty
        title="Sign in to manage an event"
        href="/login"
        action="Sign in"
      />
    );
  const admin =
    data.user.admin ||
    data.roles.some(
      (r) =>
        r.eventId === event.id &&
        r.userId === data.user?.id &&
        r.role === "organizer",
    );
  if (!admin)
    return (
      <Empty
        title="Organizer access required"
        href={`/events/${event.id}/judging`}
        action="Open judging workspace"
      >
        Judges, chairs and publishers use the judging workspace for their
        assigned responsibilities.
      </Empty>
    );
  if (editing)
    return (
      <>
        <button
          className="text-button"
          type="button"
          onClick={() => setEditing(false)}
        >
          Back to operations
        </button>
        <EventEditor key={event.version} event={event} />
      </>
    );
  const registrations = data.registrations.filter(
    (r) => r.eventId === event.id,
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Run your event</h1>
          <p>
            {event.title} / policy version {event.version}
          </p>
        </div>
        <button
          className="button secondary"
          type="button"
          disabled={event.status === "archived"}
          onClick={() => setEditing(true)}
        >
          Edit configuration
        </button>
      </div>
      <div className="operations-summary">
        <div>
          <strong>
            {registrations.filter((r) => r.status === "confirmed").length}
          </strong>
          <span>Confirmed registrations</span>
        </div>
        <div>
          <strong>
            {registrations.filter((r) => r.status === "pending").length}
          </strong>
          <span>Awaiting approval</span>
        </div>
        <div>
          <strong>
            {registrations.filter((r) => r.status === "waitlisted").length}
          </strong>
          <span>On the waitlist</span>
        </div>
      </div>
      <div className="actions">
        {event.status === "draft" && (
          <Action
            confirm="Publish this configuration and make the event visible under its visibility policy?"
            command={{
              type: "event.publish",
              eventId: event.id,
              version: event.version,
            }}
          >
            Publish event
          </Action>
        )}
        <Link className="button secondary" href={`/events/${event.id}`}>
          Preview event page
        </Link>
        <Link className="button secondary" href={`/events/${event.id}/judging`}>
          Judging & coverage
        </Link>
        <a className="button secondary" href={`/api/events/${event.id}/export`}>
          Export registrations (CSV)
        </a>
      </div>
      <SectionLinks
        items={[
          ["operations-registrations", "Registrations"],
          ["operations-roles", "Roles"],
          ["operations-surveys", "Survey reporting"],
          ["operations-history", "Audit history"],
        ]}
      />
      <section className="section" id="operations-registrations">
        <h2>Registration operations</h2>
        <p>
          Review each request and record a reason. Private answers are visible
          only here and to the participant.
        </p>
        {registrations.length ? (
          registrations.map((r) => (
            <details className="operation-row" key={r.id}>
              <summary>
                {data.users.find((u) => u.id === r.userId)?.name ??
                  "Participant"}{" "}
                <Badge>{r.status}</Badge>
              </summary>
              <dl>
                <dt>Venue</dt>
                <dd>{r.venue}</dd>
                <dt>Modes</dt>
                <dd>{r.modes.join(", ")}</dd>
                <dt>Consent policy version</dt>
                <dd>{r.policyVersion}</dd>
                {Object.entries(r.answers).map(([key, answer]) => (
                  <div key={key}>
                    <dt>
                      {event.questions.find((q) => q.id === key)?.label ?? key}
                    </dt>
                    <dd>
                      {Array.isArray(answer)
                        ? answer.join(", ")
                        : String(answer)}
                    </dd>
                  </div>
                ))}
              </dl>
              <Form
                submit="Apply registration decision"
                onSubmit={(f) =>
                  run({
                    type: "registration.decide",
                    eventId: event.id,
                    userId: r.userId,
                    decision: field(f, "decision") as
                      | "approve"
                      | "reject"
                      | "suspend"
                      | "reinstate",
                    reason: field(f, "reason"),
                  })
                }
              >
                <label className="field">
                  Decision
                  <select name="decision">
                    <option value="approve">
                      Approve pending registration
                    </option>
                    <option value="reject">Reject registration</option>
                    <option value="suspend">Suspend participation</option>
                    <option value="reinstate">
                      Reinstate suspended / rejected registration
                    </option>
                  </select>
                </label>
                <Input name="reason" label="Decision reason" required />
              </Form>
            </details>
          ))
        ) : (
          <Empty title="No registrations yet">
            Publish your event and share its link.
          </Empty>
        )}
      </section>
      <section className="section" id="operations-roles">
        <h2>Delegated roles</h2>
        <p>
          Chair, judge, organizer and publisher are separate roles. A
          participant cannot self-select a privileged role.
        </p>
        <RoleForm event={event} />
        {data.roles
          .filter((r) => r.eventId === event.id)
          .map((r) => (
            <div className="list-row" key={`${r.userId}-${r.role}`}>
              <span>
                {data.users.find((u) => u.id === r.userId)?.name ?? r.userId}{" "}
                <Badge>{r.role}</Badge>
              </span>
              <Action
                secondary
                command={{
                  type: "role.set",
                  eventId: event.id,
                  userId: r.userId,
                  role: r.role,
                  enabled: false,
                  reason: "Role revoked through event administration.",
                }}
              >
                Revoke
              </Action>
            </div>
          ))}
      </section>
      <section className="section" id="operations-surveys">
        <h2>Identified survey reporting</h2>
        {data.surveys
          .filter((s) => s.eventId === event.id)
          .map((s) => (
            <details key={s.id} className="operation-row">
              <summary>
                {s.title} /{" "}
                {data.responses.filter((r) => r.surveyId === s.id).length}{" "}
                responses
              </summary>
              {data.responses
                .filter((r) => r.surveyId === s.id)
                .map((r) => (
                  <div key={r.userId} className="comment">
                    <strong>
                      {data.users.find((u) => u.id === r.userId)?.name ??
                        r.userId}
                    </strong>
                    <dl>
                      {Object.entries(r.answers).map(([key, answer]) => (
                        <div key={key}>
                          <dt>
                            {s.questions.find((q) => q.id === key)?.label ??
                              key}
                          </dt>
                          <dd>
                            {Array.isArray(answer)
                              ? answer.join(", ")
                              : String(answer)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
            </details>
          ))}
      </section>
      <section className="section" id="operations-history">
        <h2>Audit history</h2>
        <div className="audit-list">
          {data.audit
            .filter((a) => a.eventId === event.id)
            .map((a) => (
              <div className="audit-row" key={a.id}>
                <div>
                  <strong>{a.action}</strong>
                  <p>{a.reason || "Standard authorized operation"}</p>
                </div>
                <div>
                  <span>
                    {data.users.find((u) => u.id === a.actor)?.name ??
                      "Authorized user"}
                  </span>
                  <small>
                    <DateLabel value={a.at} />
                  </small>
                </div>
              </div>
            ))}
        </div>
      </section>
      {data.user.admin && (
        <details className="section">
          <summary>Clone event configuration</summary>
          <Form
            submit="Create independent event draft"
            onSubmit={(f) =>
              run({
                type: "event.clone",
                eventId: event.id,
                title: field(f, "title"),
              })
            }
          >
            <Input name="title" label="New event title" required />
            <p>
              Copies configuration only, never registrations, team memberships,
              media, submissions or reviews.
            </p>
          </Form>
        </details>
      )}
      {event.status !== "archived" && (
        <details className="section danger-zone">
          <summary>Archive event</summary>
          <Form
            submit="Archive as read-only"
            onSubmit={(f) =>
              run({
                type: "event.archive",
                eventId: event.id,
                version: event.version,
                reason: field(f, "reason"),
              })
            }
          >
            <Input name="reason" label="Archival reason" required />
          </Form>
        </details>
      )}
    </>
  );
}
function RoleForm({ event }: { event: Event }) {
  const { data, run } = usePlatform();
  if (!data) return null;
  return (
    <Form
      className="compact-form"
      submit="Grant role"
      onSubmit={(f) =>
        run({
          type: "role.set",
          eventId: event.id,
          userId: field(f, "userId"),
          role: field(f, "role") as Role,
          enabled: true,
          reason: field(f, "reason"),
        })
      }
    >
      <label className="field">
        Account
        <select name="userId" required>
          {data.users
            .filter((u) => u.active)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
        </select>
      </label>
      <label className="field">
        Role
        <select name="role">
          <option value="judge">Judge</option>
          {data.user?.admin && (
            <>
              <option value="organizer">Organizer</option>
              <option value="chair">Judging chair</option>
              <option value="publisher">Results approver / publisher</option>
            </>
          )}
        </select>
      </label>
      <Input name="reason" label="Access justification" required />
    </Form>
  );
}
export function OrganizationAdmin() {
  const { data } = usePlatform();
  if (!data?.user?.admin) return null;
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Organization workspace</h1>
          <p>
            Manage event ownership and account access without exposing private
            project drafts.
          </p>
        </div>
        <Link className="button" href="/events/new">
          Create event
        </Link>
      </div>
      <h2>Events</h2>
      {data.events.map((e) => (
        <div className="list-row" key={e.id}>
          <Link href={`/events/${e.id}/manage`}>{e.title}</Link>
          <Badge>{e.status}</Badge>
        </div>
      ))}
      <section className="section">
        <h2>Account directory</h2>
        <p>
          People appear after their first managed sign-in. Suspension revokes
          application sessions on the next request.
        </p>
        {data.users.map((u) => (
          <div className="operation-row" key={u.id}>
            <strong>{u.name}</strong>
            <p className="mono break-word">Account ID: {u.id}</p>
            <Badge>{u.active ? "Active" : "Suspended"}</Badge>
            {u.id !== data.user?.id && (
              <Action
                secondary
                confirm={`${u.active ? "Suspend" : "Restore"} this account's platform access?`}
                command={{
                  type: "user.access",
                  userId: u.id,
                  active: !u.active,
                  reason: "Organization administrator changed account access.",
                }}
              >
                {u.active ? "Suspend access" : "Restore access"}
              </Action>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
