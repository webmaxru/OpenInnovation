"use client";

import { useState } from "react";
import type { Assignment, Event } from "@/lib/model";
import { Evidence, Media } from "./participant";
import { usePlatform } from "./platform-context";
import {
  Action,
  Badge,
  DateLabel,
  Empty,
  Form,
  field,
  Input,
  instant,
  localDateInput,
  number,
  Textarea,
} from "./ui";

export function Competition({ event, tab }: { event: Event; tab: string }) {
  const { data, run } = usePlatform();
  const [selected, setSelected] = useState("");
  if (!data) return null;
  if (tab === "results") {
    const result = data.publishedResults.find((r) => r.eventId === event.id);
    return (
      <>
        <div className="page-heading">
          <div>
            <h1>Event results</h1>
            <p>
              Human-reviewed work, recognized through an approved result set.
            </p>
          </div>
        </div>
        {result ? (
          <>
            <p>
              Published version {result.version} /{" "}
              <DateLabel
                value={result.publishedAt ?? ""}
                timezone={event.timezone}
              />
            </p>
            <p className="prose">{result.reason}</p>
            <div className="results-list">
              {result.placements.map((p) => (
                <div className="award-row" key={`${p.snapshotId}-${p.award}`}>
                  <span className="placement">{p.place}</span>
                  <div>
                    <Badge tone="green">{p.award}</Badge>
                    <h2>{p.title}</h2>
                    <small className="mono">
                      Official receipt {p.snapshotId}
                    </small>
                  </div>
                </div>
              ))}
            </div>
            <p>
              Private judge scores and comments are not released with awards.
            </p>
          </>
        ) : (
          <Empty title="Results are not published yet">
            Proposed awards remain private until independent approval, review
            coverage and embargo checks pass.
          </Empty>
        )}
      </>
    );
  }
  if (!data.user)
    return (
      <Empty title="Sign in to access judging" href="/login" action="Sign in" />
    );
  const roles = data.roles
    .filter((r) => r.eventId === event.id && r.userId === data.user?.id)
    .map((r) => r.role);
  const isChair = roles.includes("chair");
  const publisher = roles.includes("publisher");
  if (!isChair && !publisher && !roles.includes("judge"))
    return (
      <Empty title="You have no judging role for this event">
        An organizer must appoint you before assignments become available.
      </Empty>
    );
  const assignments = data.assignments.filter(
    (a) => a.eventId === event.id && a.judgeId === data.user?.id,
  );
  const assignment = assignments.find((a) => a.id === selected);
  const rows =
    data.standings.find((s) => s.eventId === event.id)?.entries ?? [];
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Judging workspace</h1>
          <p>
            Evaluate the official evidence. Keep your independent assessment
            private.
          </p>
        </div>
        <Badge>Quorum: {event.quorum}</Badge>
      </div>
      {assignment ? (
        <>
          <button
            className="text-button"
            type="button"
            onClick={() => setSelected("")}
          >
            Back to assignment queue
          </button>
          <Review key={assignment.id} event={event} assignment={assignment} />
        </>
      ) : (
        roles.includes("judge") && (
          <section className="section">
            <h2>Your assignments</h2>
            {assignments.length ? (
              assignments.map((a) => (
                <button
                  className="assignment-row"
                  key={a.id}
                  type="button"
                  onClick={() => setSelected(a.id)}
                >
                  <div>
                    <h3>
                      {data.snapshots.find((s) => s.id === a.snapshotId)
                        ?.content.title ?? "Unavailable evidence"}
                    </h3>
                    <small>Official snapshot only</small>
                  </div>
                  <Badge>{a.status}</Badge>
                </button>
              ))
            ) : (
              <Empty title="No assignments yet">
                Your chair will assign official submissions after the submission
                window closes.
              </Empty>
            )}
          </section>
        )
      )}
      {(isChair || publisher) && (
        <>
          <section className="section">
            <h2>Coverage & provisional ranking</h2>
            <p>
              Missing reviews are missing, never zero. Displayed totals are
              rounded to two decimals; internal ordering uses exact weighted
              numerators. Equal full-precision scores remain tied and require a
              reasoned human award decision.
            </p>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Official submission</th>
                    <th>Finalized reviews</th>
                    <th>Weighted score</th>
                    <th>Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.snapshotId}>
                      <td>
                        {r.title}
                        <small className="mono">{r.snapshotId}</small>
                      </td>
                      <td>
                        {r.reviews}/{event.quorum}
                      </td>
                      <td>
                        {r.score === null ? "Not reviewed" : r.score.toFixed(2)}
                      </td>
                      <td>
                        <Badge
                          tone={r.reviews >= event.quorum ? "green" : "amber"}
                        >
                          {r.reviews >= event.quorum ? "Ready" : "Below quorum"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length === 0 && (
              <Empty title="No active official submissions">
                Participants must explicitly submit their projects first.
              </Empty>
            )}
          </section>
          {isChair && (
            <>
              <section className="section">
                <h2>Assign an independent judge</h2>
                <Form
                  submit="Assign official snapshot"
                  onSubmit={(f) =>
                    run({
                      type: "judge.assign",
                      eventId: event.id,
                      snapshotId: field(f, "snapshotId"),
                      judgeId: field(f, "judgeId"),
                    })
                  }
                >
                  <label className="field">
                    Active official submission
                    <select name="snapshotId" required>
                      {rows.map((r) => (
                        <option value={r.snapshotId} key={r.snapshotId}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Appointed judge
                    <select name="judgeId" required>
                      {data.roles
                        .filter(
                          (r) => r.eventId === event.id && r.role === "judge",
                        )
                        .map((r) => (
                          <option key={r.userId} value={r.userId}>
                            {data.users.find((u) => u.id === r.userId)?.name ??
                              r.userId}
                          </option>
                        ))}
                    </select>
                  </label>
                  <p>
                    Self-review, duplicate assignments and declared conflicts
                    are rejected.
                  </p>
                </Form>
              </section>
              <section className="section">
                <h2>Review moderation</h2>
                {data.assignments
                  .filter((a) => a.eventId === event.id)
                  .map((a) => (
                    <details className="operation-row" key={a.id}>
                      <summary>
                        {data.snapshots.find((s) => s.id === a.snapshotId)
                          ?.content.title ?? a.snapshotId}{" "}
                        /{" "}
                        {data.users.find((u) => u.id === a.judgeId)?.name ??
                          a.judgeId}{" "}
                        <Badge>{a.status}</Badge>
                      </summary>
                      <p>{a.feedback}</p>
                      <p className="muted">Private note: {a.note || "None"}</p>
                      <Form
                        submit="Record moderation decision"
                        onSubmit={(f) =>
                          run({
                            type: "judge.moderate",
                            assignmentId: a.id,
                            action: field(f, "action") as "reopen" | "exclude",
                            reason: field(f, "reason"),
                          })
                        }
                      >
                        <label className="field">
                          Action
                          <select name="action">
                            <option value="reopen">
                              Reopen for the original judge
                            </option>
                            <option value="exclude">
                              Exclude from aggregation
                            </option>
                          </select>
                        </label>
                        <Input
                          name="reason"
                          label="Moderation reason"
                          required
                        />
                      </Form>
                    </details>
                  ))}
              </section>
              <ResultProposal event={event} />
            </>
          )}
          <section className="section">
            <h2>Result proposals & release</h2>
            {data.proposals
              .filter((r) => r.eventId === event.id)
              .slice()
              .reverse()
              .map((r) => (
                <div className="operation-row" key={r.id}>
                  <div className="section-heading">
                    <h3>Result version {r.version}</h3>
                    <Badge>
                      {r.publishedAt
                        ? "Published"
                        : r.approvedBy
                          ? "Approved, not released"
                          : "Awaiting independent approval"}
                    </Badge>
                  </div>
                  <p>{r.reason}</p>
                  <ul>
                    {r.placements.map((p) => (
                      <li key={`${p.snapshotId}-${p.award}`}>
                        {p.place}. {p.award} /{" "}
                        {data.snapshots.find((s) => s.id === p.snapshotId)
                          ?.content.title ?? p.snapshotId}
                      </li>
                    ))}
                  </ul>
                  <p>
                    Embargo until{" "}
                    <DateLabel value={r.embargoAt} timezone={event.timezone} />
                  </p>
                  {publisher && !r.publishedAt && (
                    <div className="actions">
                      {!r.approvedBy && (
                        <Action
                          confirm="Approve this exact result version and its competition evidence?"
                          command={{ type: "results.approve", resultId: r.id }}
                        >
                          Approve exact version
                        </Action>
                      )}
                      {r.approvedBy && (
                        <Action
                          confirm="Publish this approved result set to everyone who can view this event?"
                          command={{ type: "results.publish", resultId: r.id }}
                        >
                          Publish approved results
                        </Action>
                      )}
                    </div>
                  )}
                </div>
              ))}
          </section>
        </>
      )}
    </>
  );
}
function Review({
  event,
  assignment,
}: {
  event: Event;
  assignment: Assignment;
}) {
  const { data, run } = usePlatform();
  const snapshot = data?.snapshots.find((s) => s.id === assignment.snapshotId);
  const editable = !["finalized", "conflict", "excluded"].includes(
    assignment.status,
  );
  if (!snapshot)
    return (
      <Empty title="Evidence is no longer available">
        A conflict, revoked role or withdrawn assignment can remove access.
        Contact the chair.
      </Empty>
    );
  return (
    <section className="section">
      <div className="section-heading">
        <h2>{snapshot.content.title}</h2>
        <Badge>Official v{snapshot.number}</Badge>
      </div>
      <p>
        Submitted{" "}
        <DateLabel value={snapshot.submittedAt} timezone={event.timezone} /> /
        policy v{snapshot.policyVersion}
      </p>
      <p className="mono break-word">SHA-256: {snapshot.hash}</p>
      <div className="review-layout">
        <article className="reading">
          <h3>Official evidence</h3>
          <p>{snapshot.content.summary}</p>
          <p className="prose">{snapshot.content.description}</p>
          <Evidence content={snapshot.content} />
          <Media
            assetIds={snapshot.assets.map((a) => a.id)}
            transcript={snapshot.content.transcript}
            snapshotId={snapshot.id}
          />
          <h3>Team at submission</h3>
          <ul>
            {snapshot.members.map((m) => (
              <li key={m.userId}>
                {m.name} / {m.role}
              </li>
            ))}
          </ul>
        </article>
        <div className="review-form">
          <Form
            key={assignment.version}
            submit={editable ? "Save review" : "Review finalized"}
            disabled={!editable}
            onSubmit={(f) =>
              run({
                type: "judge.review",
                assignmentId: assignment.id,
                version: assignment.version,
                scores: Object.fromEntries(
                  assignment.rubric.map((c) => [
                    c.id,
                    field(f, c.id) === "" ? null : number(f, c.id),
                  ]),
                ),
                feedback: field(f, "feedback"),
                note: field(f, "note"),
                finalize: field(f, "mode") === "finalize",
              })
            }
          >
            <h3>Your independent review</h3>
            <p>
              1: little evidence / 3: meets the baseline / 5: exceptional
              evidence. Add an evidence-based rationale, not a popularity
              judgment.
            </p>
            {assignment.rubric.map((c) => (
              <label className="field" key={c.id}>
                {c.title} ({c.weight}%)
                <select
                  name={c.id}
                  defaultValue={assignment.scores[c.id] ?? ""}
                >
                  <option value="">Not reviewed</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <Textarea
              name="feedback"
              label="Evidence-based rationale"
              value={assignment.feedback}
              maxLength={5000}
            />
            <Textarea
              name="note"
              label="Private chair note"
              value={assignment.note}
              maxLength={5000}
              rows={3}
            />
            <label className="field">
              Save mode
              <select name="mode">
                <option value="draft">
                  Save draft (incomplete scores allowed)
                </option>
                <option value="finalize">Finalize and lock this review</option>
              </select>
            </label>
          </Form>
        </div>
      </div>
      {!["conflict", "excluded"].includes(assignment.status) && (
        <details className="section danger-zone">
          <summary>Declare a conflict of interest</summary>
          <p>
            This immediately removes your evidence access and excludes any
            finalized score. The chair must assign another judge.
          </p>
          <Form
            submit="Declare conflict and recuse"
            onSubmit={(f) =>
              run({
                type: "judge.conflict",
                assignmentId: assignment.id,
                reason: field(f, "reason"),
              })
            }
          >
            <Textarea
              name="reason"
              label="Private conflict explanation"
              required
              maxLength={1000}
              rows={3}
            />
          </Form>
        </details>
      )}
    </section>
  );
}
function ResultProposal({ event }: { event: Event }) {
  const { data, run } = usePlatform();
  const rows =
    data?.standings.find((s) => s.eventId === event.id)?.entries ?? [];
  const [awardIds, setAwardIds] = useState(["first"]);
  return (
    <section className="section">
      <h2>Recommend awards</h2>
      <p>
        This is a human recommendation, not automatic winner selection. Explain
        ties and special recognition. An independent, non-conflicted publisher
        must approve it.
      </p>
      <Form
        submit="Create private result proposal"
        onSubmit={(f) =>
          run({
            type: "results.propose",
            eventId: event.id,
            placements: awardIds.map((_, i) => ({
              snapshotId: field(f, `snapshot-${i}`),
              award: field(f, `award-${i}`),
              place: number(f, `place-${i}`),
            })),
            reason: field(f, "reason"),
            embargoAt: instant(f, "embargoAt"),
          })
        }
      >
        {awardIds.map((id, i) => (
          <div className="question-row" key={id}>
            <label className="field">
              Submission
              <select name={`snapshot-${i}`}>
                {rows.map((r) => (
                  <option key={r.snapshotId} value={r.snapshotId}>
                    {r.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="form-grid">
              <Input
                name={`award-${i}`}
                label="Award name"
                required
                value="Innovation award"
              />
              <Input
                name={`place-${i}`}
                label="Placement (shared places allowed)"
                type="number"
                value={i + 1}
                required
              />
            </div>
          </div>
        ))}
        <button
          className="button secondary"
          type="button"
          onClick={() => setAwardIds([...awardIds, crypto.randomUUID()])}
        >
          Add award
        </button>
        <Textarea
          name="reason"
          label="Award rationale and tie decisions"
          required
          maxLength={1000}
        />
        <Input
          name="embargoAt"
          label="Earliest publication (your local time)"
          type="datetime-local"
          value={localDateInput(new Date().toISOString())}
          required
        />
      </Form>
    </section>
  );
}
