"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { PlatformView } from "@/lib/domain";
import type { Event, ProjectContent } from "@/lib/model";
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
  lines,
  Questions,
  readAnswers,
  SectionLinks,
  Textarea,
} from "./ui";

const blank: ProjectContent = {
  title: "",
  summary: "",
  description: "",
  challengeId: "",
  tags: [],
  repositoryUrl: "",
  demoUrl: "",
  transcript: "",
  assetIds: [],
  answers: {},
};
const open = (event: Event, kind: keyof Event["windows"]) =>
  event.status === "published" &&
  Date.parse(event.windows[kind].opensAt) <= Date.now() &&
  Date.now() < Date.parse(event.windows[kind].closesAt);
export function Participant({ event, tab }: { event: Event; tab: string }) {
  const { data } = usePlatform();
  if (tab === "register") return <Registration event={event} />;
  if (tab === "projects") return <Projects event={event} />;
  const registration = data?.registrations.find(
    (r) => r.eventId === event.id && r.userId === data.user?.id,
  );
  const demo = data?.demo?.eventIds.includes(event.id);
  return (
    <>
      <div className="page-heading">
        <div>
          {event.status !== "published" && <Badge>{event.status}</Badge>}
          <h1>{event.title}</h1>
          <p>{event.summary}</p>
        </div>
      </div>
      <div className="event-overview">
        <section>
          <h2>About this event</h2>
          <p className="prose">{event.description}</p>
          <div className="actions">
            {registration ? (
              <>
                <Badge>{registration.status}</Badge>
                <Link
                  className="button secondary"
                  href={`/events/${event.id}/register`}
                >
                  Manage registration
                </Link>
              </>
            ) : demo ? (
              data?.demo?.persona ? (
                <Badge tone="demo">Demonstration event</Badge>
              ) : (
                <Link className="button" href="/tour">
                  See it from the inside
                </Link>
              )
            ) : open(event, "registration") ? (
              <Link
                className="button"
                href={data?.user ? `/events/${event.id}/register` : "/login"}
              >
                Register for this event
              </Link>
            ) : (
              <Badge>Registration closed</Badge>
            )}
            {registration?.status === "confirmed" &&
              open(event, "building") && (
                <Link
                  className="button"
                  href={`/events/${event.id}/projects/new`}
                >
                  Create project
                </Link>
              )}
          </div>
        </section>
        <aside className="event-facts">
          <h2>Plan your time</h2>
          <dl>
            <dt>Registration closes</dt>
            <dd>
              <DateLabel
                value={event.windows.registration.closesAt}
                timezone={event.timezone}
              />
            </dd>
            <dt>Official submission closes</dt>
            <dd>
              <DateLabel
                value={event.windows.submission.closesAt}
                timezone={event.timezone}
              />
            </dd>
            <dt>Team size</dt>
            <dd>Up to {event.teamLimit} people</dd>
            <dt>Venue</dt>
            <dd>{event.venues.join(" / ")}</dd>
          </dl>
          <Link href={`/events/${event.id}/schedule`}>Full schedule</Link>
        </aside>
      </div>
      <section className="section">
        <h2>Choose your challenge</h2>
        {event.challenges.map((c) => (
          <div className="challenge-row" key={c.id}>
            <h3>
              <Link
                href={`/events/${event.id}/projects?challenge=${encodeURIComponent(c.id)}`}
              >
                {c.title}
              </Link>
            </h3>
            <p>{c.description}</p>
          </div>
        ))}
      </section>
      <section className="section reading">
        <h2>How your work is evaluated</h2>
        <p>
          Submit an official snapshot before the exclusive closing time.
          Workspace changes do not update that snapshot. At least {event.quorum}{" "}
          independent finalized review{event.quorum === 1 ? "" : "s"} per entry
          are required before results can be approved.
        </p>
        <ul className="rubric-summary">
          {event.rubric.map((c) => (
            <li key={c.id}>
              <span>{c.title}</span>
              <strong>{c.weight}%</strong>
            </li>
          ))}
        </ul>
        <p>
          Scores use a 1-5 scale. Likes and bookmarks do not affect judging.
          Humans recommend, independently approve, then publish awards.
        </p>
        <h3>Participation policy</h3>
        <p className="prose">{event.consent}</p>
        <h3>Need help?</h3>
        <p>{event.contact}</p>
      </section>
    </>
  );
}
function Registration({ event }: { event: Event }) {
  const { data, run } = usePlatform();
  if (!data?.user)
    return <Empty title="Sign in to register" href="/login" action="Sign in" />;
  const registration = data.registrations.find(
    (r) => r.eventId === event.id && r.userId === data.user?.id,
  );
  const available = open(event, "registration");
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Your registration</h1>
          <p>
            Choose how you will take part. Answers are private to you and the
            event organizers.
          </p>
        </div>
        {registration && <Badge>{registration.status}</Badge>}
      </div>
      {!available && (
        <p className="alert">
          Registration changes are closed. Contact the organizer if you need a
          correction.
        </p>
      )}
      <Form
        key={registration?.version ?? 0}
        submit={
          registration?.status === "confirmed"
            ? "Update registration"
            : "Confirm registration"
        }
        disabled={!available}
        onSubmit={(f) =>
          run({
            type: "registration.save",
            eventId: event.id,
            version: registration?.version ?? 0,
            modes: [
              checked(f, "participant") ? ("participant" as const) : null,
              checked(f, "advisor") ? ("advisor" as const) : null,
            ].filter((m): m is "participant" | "advisor" => m !== null),
            invitations: checked(f, "invitations"),
            venue: field(f, "venue"),
            answers: readAnswers(f, event.questions),
            confirm: field(f, "saveMode") !== "draft",
            consent: checked(f, "consent"),
            policyVersion: event.version,
          })
        }
      >
        <h2>Participation</h2>
        <Check
          name="participant"
          value={registration?.modes.includes("participant") ?? true}
        >
          I want to build a project
        </Check>
        <Check name="advisor" value={registration?.modes.includes("advisor")}>
          I can advise other teams
        </Check>
        <Check name="invitations" value={registration?.invitations ?? true}>
          Allow registered project owners to invite me to a team
        </Check>
        <label className="field">
          Venue
          <select
            name="venue"
            defaultValue={registration?.venue ?? event.venues[0]}
          >
            {event.venues.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <Questions
          questions={event.questions}
          answers={registration?.answers}
        />
        <h2>Review & consent</h2>
        <p className="prose">{event.consent}</p>
        <Check name="consent" value={!!registration?.consent}>
          I accept the event participation policy (version {event.version})
        </Check>
        <label className="field">
          Save as
          <select name="saveMode" defaultValue="confirm">
            <option value="confirm">
              Confirmed registration / approval request
            </option>
            {registration?.status !== "confirmed" && (
              <option value="draft">Private draft - not registered</option>
            )}
          </select>
        </label>
        <p>
          Capacity is checked when you confirm. Full events use a waitlist
          {event.approvalRequired ? "; organizer approval is required" : ""}.
        </p>
      </Form>
      {registration &&
        !["withdrawn", "draft"].includes(registration.status) &&
        event.status === "published" && (
          <section className="section">
            <h2>Leave this event</h2>
            <p>
              Transfer ownership first if you are a project's only owner.
              Historical submissions remain unchanged.
            </p>
            <Action
              secondary
              confirm="Withdraw your registration and remove your active team memberships? Historical submission evidence will be retained."
              command={{ type: "registration.withdraw", eventId: event.id }}
            >
              Withdraw registration
            </Action>
          </section>
        )}
    </>
  );
}
function Projects({ event }: { event: Event }) {
  const { data } = usePlatform();
  const params = useSearchParams();
  const router = useRouter();
  const query = params.get("q") ?? "";
  const challenge = params.get("challenge") ?? "";
  const own = params.get("mine") === "1";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    router.replace(`/events/${event.id}/projects?${next}`);
  };
  const projects =
    data?.projects
      .filter(
        (p) =>
          p.eventId === event.id &&
          (!own || p.isMember) &&
          (!challenge || p.content.challengeId === challenge) &&
          `${p.content.title} ${p.content.summary} ${p.content.tags.join(" ")}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      )
      .sort(
        (a, b) =>
          a.content.title.localeCompare(b.content.title) ||
          a.id.localeCompare(b.id),
      ) ?? [];
  const mine = data?.registrations.some(
    (r) =>
      r.eventId === event.id &&
      r.userId === data.user?.id &&
      r.status === "confirmed",
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Projects</h1>
          <p>
            Explore what people are building. Private drafts are visible only to
            their teams.
          </p>
        </div>
        {mine && open(event, "building") && (
          <Link className="button" href={`/events/${event.id}/projects/new`}>
            Create project
          </Link>
        )}
      </div>
      <div className="filters">
        <label className="field">
          Search projects
          <input
            type="search"
            value={query}
            onChange={(e) => update("q", e.target.value)}
            placeholder="Title, summary or skill"
          />
        </label>
        <label className="field">
          Challenge
          <select
            value={challenge}
            onChange={(e) => update("challenge", e.target.value)}
          >
            <option value="">All challenges</option>
            {event.challenges.map((c) => (
              <option value={c.id} key={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={own}
            onChange={(e) => update("mine", e.target.checked ? "1" : "")}
          />
          My teams only
        </label>
      </div>
      {projects.length ? (
        <>
          <p className="muted">
            {projects.length} visible project{projects.length === 1 ? "" : "s"}
          </p>
          <div className="project-list">
            {projects.slice((page - 1) * 12, page * 12).map((p) => (
              <Link
                className="project-row"
                href={`/events/${event.id}/projects/${p.id}`}
                key={p.id}
              >
                <div>
                  <div className="tags">
                    <Badge>
                      {p.published ? "Community project" : "Private draft"}
                    </Badge>
                    {p.recruiting && <Badge tone="green">Recruiting</Badge>}
                  </div>
                  <h2>{p.content.title}</h2>
                  <p>{p.content.summary}</p>
                  <small>{p.content.tags.join(" / ")}</small>
                </div>
                <span>
                  {p.members.length} member{p.members.length === 1 ? "" : "s"}{" "}
                  <span aria-hidden="true">&rarr;</span>
                </span>
              </Link>
            ))}
          </div>
          <div className="pagination">
            <button
              className="button secondary"
              type="button"
              disabled={page === 1}
              onClick={() => update("page", String(page - 1))}
            >
              Previous
            </button>
            <span>Page {page}</span>
            <button
              className="button secondary"
              type="button"
              disabled={page * 12 >= projects.length}
              onClick={() => update("page", String(page + 1))}
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <Empty
          title={
            data?.user
              ? "No visible projects match"
              : "Join the event to discover projects"
          }
        >
          Try a different filter or create the first project after registration.
        </Empty>
      )}
    </>
  );
}
type VisibleProject = PlatformView["projects"][number];
export function ProjectPage({
  event,
  projectId,
}: {
  event: Event;
  projectId: string;
}) {
  const { data, run, reload } = usePlatform();
  const router = useRouter();
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [newAssets, setNewAssets] = useState<string[]>([]);
  if (!data?.user)
    return (
      <Empty
        title="Sign in to access a project"
        href="/login"
        action="Sign in"
      />
    );
  const project = data.projects.find(
    (p) => p.id === projectId && p.eventId === event.id,
  );
  const isNew = projectId === "new";
  if (!isNew && !project)
    return (
      <Empty title="Project not found">
        The project may be private, removed or unavailable to your account.
      </Empty>
    );
  const content = project?.content ?? blank;
  const editable = (isNew || project?.canEdit) && open(event, "building");
  const snapshot = data.snapshots.find(
    (s) => s.id === project?.officialSnapshotId,
  );
  const canSubmit = project?.canEdit && open(event, "submission");
  return (
    <>
      <Link className="back-link" href={`/events/${event.id}/projects`}>
        Back to projects
      </Link>
      <div className="page-heading">
        <div>
          <div className="tags">
            <Badge>
              {project?.published
                ? "Published project page"
                : "Private workspace"}
            </Badge>
            {snapshot && (
              <Badge tone="official">Official v{snapshot.number}</Badge>
            )}
          </div>
          <h1>{isNew ? "Start your project" : content.title}</h1>
          <p>
            {isNew
              ? "Start small. Your draft stays private until you publish it to the event."
              : content.summary}
          </p>
        </div>
      </div>
      {project && (
        <SectionLinks
          items={[
            ["project-workspace", "Workspace"],
            ["project-media", "Media"],
            ["project-team", "Team"],
            ...(project.canEdit
              ? [["project-submit", "Publish & submit"] as const]
              : []),
            ...(snapshot
              ? [["project-receipt", "Official receipt"] as const]
              : []),
          ]}
        />
      )}
      {snapshot && project && snapshot.projectVersion !== project.version && (
        <p className="alert warning">
          Your workspace has changed since official version {snapshot.number}.
          Judges still receive the submitted snapshot. Resubmit while the
          submission window is open to replace it.
        </p>
      )}
      <div id="project-workspace">
        {editable ? (
          <Form
            key={`${project?.id ?? "new"}-${project?.version ?? 0}`}
            submit={isNew ? "Create private project" : "Save workspace"}
            disabled={uploading}
            onSubmit={async (f) => {
              const next: ProjectContent = {
                title: field(f, "title"),
                summary: field(f, "summary"),
                description: field(f, "description"),
                challengeId: field(f, "challengeId"),
                tags: lines(field(f, "tags")),
                repositoryUrl: field(f, "repositoryUrl"),
                demoUrl: field(f, "demoUrl"),
                transcript: field(f, "transcript"),
                assetIds: [...new Set([...content.assetIds, ...newAssets])],
                answers: readAnswers(f, event.projectQuestions),
              };
              const result = await run(
                isNew
                  ? { type: "project.create", eventId: event.id, data: next }
                  : {
                      type: "project.save",
                      projectId,
                      version: project?.version ?? 0,
                      data: next,
                      recruiting: checked(f, "recruiting"),
                    },
              );
              setNewAssets([]);
              if (isNew)
                router.push(`/events/${event.id}/projects/${result.id}`);
            }}
          >
            <div className="form-grid">
              <Input
                name="title"
                label="Project title"
                value={content.title}
                required
                maxLength={120}
              />
              <label className="field">
                Primary challenge
                <select name="challengeId" defaultValue={content.challengeId}>
                  <option value="">Choose a challenge</option>
                  {event.challenges.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <Textarea
              name="summary"
              label="Short summary"
              value={content.summary}
              maxLength={280}
              rows={2}
            />
            <Textarea
              name="description"
              label="Problem, solution & evidence"
              value={content.description}
              rows={10}
            />
            <Input
              name="tags"
              label="Skills & topics, comma separated"
              value={content.tags.join(", ")}
            />
            <div className="form-grid">
              <Input
                name="repositoryUrl"
                label="Repository URL (HTTPS)"
                type="url"
                value={content.repositoryUrl}
                maxLength={2000}
              />
              <Input
                name="demoUrl"
                label="Demo URL (HTTPS)"
                type="url"
                value={content.demoUrl}
                maxLength={2000}
              />
            </div>
            <p className="muted">
              External links can change. They are not preserved evidence.
            </p>
            <Textarea
              name="transcript"
              label="Accessible demo transcript"
              value={content.transcript}
            />
            <Questions
              questions={event.projectQuestions}
              answers={content.answers}
            />
            {!isNew && (
              <Check name="recruiting" value={project?.recruiting}>
                Accept requests to join this project once its page is published
              </Check>
            )}
          </Form>
        ) : (
          <section className="reading">
            <p className="prose">{content.description}</p>
            <Evidence content={content} />
            <QuestionsRead answers={content.answers} event={event} />
          </section>
        )}
      </div>
      {project && (
        <section className="section" id="project-media">
          <h2>Media & deliverables</h2>
          <Media
            assetIds={[...new Set([...content.assetIds, ...newAssets])]}
            transcript={content.transcript}
          />
          {editable && (
            <div className="upload-area">
              <label className="field">
                Upload image or MP4 demo (maximum 25 MB, video maximum 120
                seconds)
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,video/mp4"
                  disabled={uploading}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    setUploadError("");
                    try {
                      const form = new FormData();
                      form.set("file", file);
                      form.set("projectId", project.id);
                      const response = await fetch("/api/assets", {
                        method: "POST",
                        body: form,
                      });
                      const result = await response.json();
                      if (!response.ok) throw new Error(result.error);
                      setNewAssets((previous) => [...previous, result.id]);
                      await reload();
                    } catch (error) {
                      setUploadError(
                        error instanceof Error
                          ? error.message
                          : "Upload failed. Retry.",
                      );
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
              <p>
                {uploading
                  ? "Processing media. Do not submit until it is ready."
                  : newAssets.length
                    ? "Media processed. Save the workspace to include new uploads in your project."
                    : "Images are decoded and re-encoded. Video is decoded and transcoded. Original uploads are not served."}
              </p>
              {uploadError && (
                <p className="form-error" role="alert">
                  {uploadError}
                </p>
              )}
            </div>
          )}
        </section>
      )}
      {project && <Team event={event} project={project} />}
      {project?.canEdit && (
        <section className="section submission-panel" id="project-submit">
          <h2>Publish & submit</h2>
          <p>
            A published project page is visible to the event community. An
            official submission is a separate, immutable snapshot for judges.
          </p>
          <div className="actions">
            {open(event, "building") && (
              <Action
                secondary
                command={{
                  type: "project.publish",
                  projectId,
                  version: project.version,
                }}
              >
                Publish project page
              </Action>
            )}
          </div>
          <h3>Submission checklist</h3>
          {project.readiness.length ? (
            <ul className="blockers">
              {project.readiness.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          ) : (
            <p className="ready-state">
              Your saved workspace meets the current submission requirements.
            </p>
          )}
          <p>
            Exclusive deadline:{" "}
            <DateLabel
              value={event.windows.submission.closesAt}
              timezone={event.timezone}
            />
          </p>
          {canSubmit && project.readiness.length === 0 && (
            <Action
              confirm="Submit an immutable copy of the saved workspace, team and deliverables? Unsaved form edits are not included."
              command={{
                type: "submission.submit",
                projectId,
                version: project.version,
                policyVersion: event.version,
              }}
            >
              {snapshot
                ? "Submit a new official version"
                : "Submit official version"}
            </Action>
          )}
          {!open(event, "submission") && (
            <p className="muted">The submission window is closed.</p>
          )}
        </section>
      )}
      {snapshot && (
        <section className="section receipt" id="project-receipt">
          <h2>Official submission receipt</h2>
          <dl>
            <dt>Version</dt>
            <dd>
              {snapshot.number} (workspace revision {snapshot.projectVersion})
            </dd>
            <dt>Accepted</dt>
            <dd>
              <DateLabel
                value={snapshot.submittedAt}
                timezone={event.timezone}
              />
            </dd>
            <dt>Receipt ID</dt>
            <dd className="mono">{snapshot.id}</dd>
            <dt>Integrity SHA-256</dt>
            <dd className="mono break-word">{snapshot.hash}</dd>
          </dl>
          <details>
            <summary>View the exact official evidence</summary>
            <h3>{snapshot.content.title}</h3>
            <p className="prose">{snapshot.content.description}</p>
            <Evidence content={snapshot.content} />
            <Media
              assetIds={snapshot.assets.map((a) => a.id)}
              transcript={snapshot.content.transcript}
              snapshotId={snapshot.id}
            />
          </details>
          {canSubmit && (
            <Form
              submit="Withdraw official submission"
              onSubmit={(f) =>
                run({
                  type: "submission.withdraw",
                  projectId,
                  reason: field(f, "reason"),
                })
              }
            >
              <Input name="reason" label="Withdrawal reason" required />
              <p>
                This excludes the entry from judging; receipts and historical
                snapshots remain.
              </p>
            </Form>
          )}
        </section>
      )}
      {project?.published && <Social targetId={project.id} />}
      {project?.canEdit && open(event, "building") && (
        <details className="section danger-zone">
          <summary>Delete workspace</summary>
          <p>
            Withdraw any active official submission first. Historical evidence
            is retained.
          </p>
          <Form
            submit="Delete workspace"
            onSubmit={async (f) => {
              await run({
                type: "project.delete",
                projectId,
                version: project.version,
                title: field(f, "confirmTitle"),
              });
              router.push(`/events/${event.id}/projects`);
            }}
          >
            <Input
              name="confirmTitle"
              label={`Type "${content.title}" to confirm`}
              required
            />
          </Form>
        </details>
      )}
    </>
  );
}
export function Evidence({ content }: { content: ProjectContent }) {
  return (
    <div className="evidence-links">
      {content.repositoryUrl && (
        <a
          href={content.repositoryUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Repository (external, mutable)
        </a>
      )}
      {content.demoUrl && (
        <a href={content.demoUrl} target="_blank" rel="noopener noreferrer">
          Live demo (external, mutable)
        </a>
      )}
    </div>
  );
}
export function Media({
  assetIds,
  transcript,
  snapshotId,
}: {
  assetIds: string[];
  transcript: string;
  snapshotId?: string;
}) {
  const { data } = usePlatform();
  const assets = assetIds
    .map((id) => data?.assets.find((a) => a.id === id))
    .filter((a) => !!a);
  if (!assets.length)
    return <p className="muted">No processed media attached.</p>;
  return (
    <div className="media-grid">
      {assets.map((a) => (
        <figure key={a.id}>
          {a.contentType === "image/webp" ? (
            // Authenticated media is deliberately served through the access-checking route.
            // biome-ignore lint/performance/noImgElement: private media must not enter an unauthenticated image optimizer cache.
            <img src={`/api/assets/${a.id}`} alt={a.name} loading="lazy" />
          ) : (
            <video
              controls
              preload="metadata"
              src={`/api/assets/${a.id}`}
              aria-label={a.name}
            >
              <track
                kind="captions"
                src={`/api/assets/${a.id}/captions${snapshotId ? `?snapshot=${snapshotId}` : ""}`}
                srcLang="en"
                label="Transcript (not time-aligned)"
                default
              />
            </video>
          )}
          <figcaption>
            {a.name}
            {a.duration > 0 && ` / ${a.duration.toFixed(1)} seconds`}
          </figcaption>
        </figure>
      ))}
      {transcript && (
        <details>
          <summary>Read demo transcript</summary>
          <p className="prose">{transcript}</p>
        </details>
      )}
    </div>
  );
}
function QuestionsRead({
  answers,
  event,
}: {
  answers: ProjectContent["answers"];
  event: Event;
}) {
  return (
    <dl>
      {event.projectQuestions.map((q) => (
        <div key={q.id}>
          <dt>{q.label}</dt>
          <dd>
            {Array.isArray(answers[q.id])
              ? (answers[q.id] as string[]).join(", ")
              : String(answers[q.id] ?? "")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
function Team({ event, project }: { event: Event; project: VisibleProject }) {
  const { data, run } = usePlatform();
  if (!data?.user) return null;
  const allowed = open(event, "building");
  const candidates = data.directory.filter(
    (r) =>
      r.eventId === event.id &&
      r.invitations &&
      !project.members.some((m) => m.userId === r.userId),
  );
  return (
    <section className="section" id="project-team">
      <h2>
        The team{" "}
        <span className="muted">
          {project.members.length}/{event.teamLimit}
        </span>
      </h2>
      {project.members.map((m) => (
        <div className="list-row" key={m.userId}>
          <span>
            {data.users.find((u) => u.id === m.userId)?.name ?? "Participant"}{" "}
            <Badge>{m.role}</Badge>
          </span>
          {allowed && project.canEdit && (
            <div className="actions">
              <Action
                secondary
                command={{
                  type: "team.member",
                  projectId: project.id,
                  version: project.version,
                  userId: m.userId,
                  role: m.role === "owner" ? "member" : "owner",
                }}
              >
                {m.role === "owner" ? "Make member" : "Make owner"}
              </Action>
              <Action
                secondary
                confirm="Remove this member from the live team? Official snapshots remain unchanged."
                command={{
                  type: "team.member",
                  projectId: project.id,
                  version: project.version,
                  userId: m.userId,
                  role: "remove",
                }}
              >
                Remove
              </Action>
            </div>
          )}
        </div>
      ))}
      {allowed && project.canEdit && candidates.length > 0 && (
        <Form
          className="compact-form"
          submit="Send invitation"
          onSubmit={(f) =>
            run({
              type: "team.invite",
              projectId: project.id,
              userId: field(f, "userId"),
              role: "member",
            })
          }
        >
          <label className="field">
            Invite an available participant
            <select name="userId">
              {candidates.map((r) => (
                <option key={r.userId} value={r.userId}>
                  {data.users.find((u) => u.id === r.userId)?.name}
                </option>
              ))}
            </select>
          </label>
          <p>
            An invitation adds nobody until they accept. Promote accepted
            members to co-owner when appropriate.
          </p>
        </Form>
      )}
      {allowed && !project.isMember && project.recruiting && (
        <Action command={{ type: "team.request", projectId: project.id }}>
          Request to join
        </Action>
      )}
      {allowed && project.isMember && !project.canEdit && (
        <Action
          secondary
          command={{
            type: "team.member",
            projectId: project.id,
            version: project.version,
            userId: data.user.id,
            role: "remove",
          }}
        >
          Leave team
        </Action>
      )}
      {data.relationships
        .filter((r) => r.projectId === project.id && r.state === "pending")
        .map((r) => {
          const recipient =
            r.kind === "invitation"
              ? r.userId === data.user?.id
              : project.canEdit;
          return (
            <div className="list-row" key={r.id}>
              <span>
                Pending {r.kind} /{" "}
                {data.users.find((u) => u.id === r.userId)?.name ??
                  "Participant"}
              </span>
              <div className="actions">
                {recipient ? (
                  <>
                    <Action
                      command={{
                        type: "team.respond",
                        relationshipId: r.id,
                        decision: "accept",
                      }}
                    >
                      Accept
                    </Action>
                    <Action
                      secondary
                      command={{
                        type: "team.respond",
                        relationshipId: r.id,
                        decision: "decline",
                      }}
                    >
                      Decline
                    </Action>
                  </>
                ) : (
                  <Action
                    secondary
                    command={{
                      type: "team.respond",
                      relationshipId: r.id,
                      decision: "withdraw",
                    }}
                  >
                    Withdraw
                  </Action>
                )}
              </div>
            </div>
          );
        })}
    </section>
  );
}
export function Social({ targetId }: { targetId: string }) {
  const { data, run } = usePlatform();
  if (!data?.user) return null;
  const liked = data.reactions.some(
    (r) =>
      r.targetId === targetId &&
      r.userId === data.user?.id &&
      r.kind === "like",
  );
  const saved = data.reactions.some(
    (r) =>
      r.targetId === targetId &&
      r.userId === data.user?.id &&
      r.kind === "bookmark",
  );
  const count = data.reactions.filter(
    (r) => r.targetId === targetId && r.kind === "like",
  ).length;
  return (
    <section className="section">
      <h2>Community conversation</h2>
      <div className="actions">
        <Action
          secondary
          command={{
            type: "social.toggle",
            targetId,
            kind: "like",
            enabled: !liked,
          }}
        >
          {liked ? "Unlike" : "Like"} ({count})
        </Action>
        <Action
          secondary
          command={{
            type: "social.toggle",
            targetId,
            kind: "bookmark",
            enabled: !saved,
          }}
        >
          {saved ? "Remove bookmark" : "Bookmark privately"}
        </Action>
      </div>
      <p className="muted">Engagement is not a competitive vote.</p>
      {data.comments
        .filter((c) => c.targetId === targetId)
        .map((c) => (
          <div className="comment" key={c.id}>
            <strong>
              {data.users.find((u) => u.id === c.userId)?.name ?? "Participant"}
            </strong>
            <p className="prose">{c.text}</p>
            <small>
              <DateLabel value={c.at} />
            </small>
            {(c.userId === data.user?.id ||
              data.user?.admin ||
              data.roles.some(
                (r) =>
                  r.eventId === c.eventId &&
                  r.userId === data.user?.id &&
                  r.role === "organizer",
              )) && (
              <Action
                secondary
                command={{
                  type: "comment.moderate",
                  commentId: c.id,
                  reason: "Removed through community moderation.",
                }}
              >
                Remove comment
              </Action>
            )}
          </div>
        ))}
      <Form
        submit="Post comment"
        onSubmit={(f) =>
          run({ type: "comment.add", targetId, text: field(f, "comment") })
        }
      >
        <Textarea
          name="comment"
          label="Your comment"
          required
          maxLength={3000}
          rows={3}
        />
      </Form>
    </section>
  );
}
