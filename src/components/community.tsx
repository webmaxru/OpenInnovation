"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Event, Question } from "@/lib/model";
import { Social } from "./participant";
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
  lines,
  localDateInput,
  number,
  QuestionBuilder,
  Questions,
  readAnswers,
  Textarea,
} from "./ui";

export function Community({ event, tab }: { event: Event; tab: string }) {
  const { data } = usePlatform();
  if (!data) return null;
  if (tab === "schedule") return <Schedule event={event} />;
  if (!data.user)
    return (
      <Empty
        title="Sign in to join the community"
        href="/login"
        action="Sign in"
      />
    );
  if (tab === "ideas") return <Ideas event={event} />;
  if (tab === "people") return <People event={event} />;
  return <Surveys event={event} />;
}
function Ideas({ event }: { event: Event }) {
  const { data, run } = usePlatform();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState("");
  const ideas =
    data?.ideas.filter(
      (i) =>
        i.eventId === event.id &&
        `${i.title} ${i.description} ${i.tags.join(" ")}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    ) ?? [];
  const registered = data?.registrations.some(
    (r) =>
      r.eventId === event.id &&
      r.userId === data.user?.id &&
      r.status === "confirmed",
  );
  const building =
    event.status === "published" &&
    Date.parse(event.windows.building.opensAt) <= Date.now() &&
    Date.now() < Date.parse(event.windows.building.closesAt);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Ideas worth exploring</h1>
          <p>
            A starting point for conversation, not a competitive submission.
          </p>
        </div>
      </div>
      <label className="search">
        Search ideas
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a topic or opportunity"
        />
      </label>
      {ideas.length ? (
        ideas.map((i) => (
          <article className="idea-row" key={i.id}>
            <div className="section-heading">
              <h2>{i.title}</h2>
              <button
                className="text-button"
                type="button"
                onClick={() => setExpanded(expanded === i.id ? "" : i.id)}
              >
                {expanded === i.id ? "Close conversation" : "Open conversation"}
              </button>
            </div>
            <p className="prose">{i.description}</p>
            <p className="muted">
              {i.tags.join(" / ")} /{" "}
              {data?.users.find((u) => u.id === i.userId)?.name ??
                "Participant"}
            </p>
            {registered && building && (
              <button
                type="button"
                className="button secondary"
                onClick={async () => {
                  try {
                    const result = await run({
                      type: "project.create",
                      eventId: event.id,
                      sourceIdeaId: i.id,
                      data: {
                        title: i.title,
                        summary: i.description.slice(0, 280),
                        description: i.description,
                        tags: i.tags,
                        challengeId: "",
                        repositoryUrl: "",
                        demoUrl: "",
                        transcript: "",
                        assetIds: [],
                        answers: {},
                      },
                    });
                    router.push(`/events/${event.id}/projects/${result.id}`);
                  } catch {
                    /* Shared error alert preserves the failure. */
                  }
                }}
              >
                Start a project from this idea
              </button>
            )}
            {expanded === i.id && (
              <>
                <p className="muted">
                  Conversion copies the idea with attribution. It does not add
                  its author or collaborators to your team, transfer likes or
                  submit it to judging.
                </p>
                <Social targetId={i.id} />
                {i.userId === data?.user?.id && building && (
                  <Form
                    submit="Save idea changes"
                    onSubmit={(f) =>
                      run({
                        type: "idea.save",
                        eventId: event.id,
                        ideaId: i.id,
                        version: i.version,
                        title: field(f, "title"),
                        description: field(f, "description"),
                        tags: lines(field(f, "tags")),
                      })
                    }
                  >
                    <Input
                      name="title"
                      label="Idea title"
                      value={i.title}
                      required
                    />
                    <Textarea
                      name="description"
                      label="Idea description"
                      value={i.description}
                      required
                    />
                    <Input
                      name="tags"
                      label="Tags, comma separated"
                      value={i.tags.join(", ")}
                    />
                  </Form>
                )}
              </>
            )}
          </article>
        ))
      ) : (
        <Empty title="No ideas found">
          Share an idea after your registration is confirmed, or try another
          search.
        </Empty>
      )}
      {registered && building && (
        <section className="section">
          <h2>Share an idea</h2>
          <Form
            submit="Share idea with the event"
            onSubmit={(f) =>
              run({
                type: "idea.save",
                eventId: event.id,
                version: 0,
                title: field(f, "title"),
                description: field(f, "description"),
                tags: lines(field(f, "tags")),
              })
            }
          >
            <Input name="title" label="Idea title" required maxLength={120} />
            <Textarea
              name="description"
              label="Opportunity and possible approach"
              required
            />
            <Input name="tags" label="Tags, comma separated" />
          </Form>
        </section>
      )}
    </>
  );
}
function People({ event }: { event: Event }) {
  const { data } = usePlatform();
  const [query, setQuery] = useState("");
  const [advisors, setAdvisors] = useState(false);
  const [available, setAvailable] = useState(false);
  const people =
    data?.directory
      .filter(
        (r) =>
          r.eventId === event.id &&
          (!advisors || r.modes.includes("advisor")) &&
          (!available || r.invitations),
      )
      .map((r) => ({ ...r, user: data.users.find((u) => u.id === r.userId) }))
      .filter(
        (r) =>
          r.user &&
          `${r.user.name} ${r.user.skills} ${r.user.interests}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ) ?? [];
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Find your collaborators</h1>
          <p>
            Discover people who opted into this event's directory. Advisor
            status grants no judging or project-editing access.
          </p>
        </div>
      </div>
      <div className="filters">
        <label className="field">
          Search people
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, skill or interest"
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={advisors}
            onChange={(e) => setAdvisors(e.target.checked)}
          />
          Advisors only
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
          />
          Open to invitations
        </label>
      </div>
      {people.length ? (
        people.map((r) => (
          <article key={r.userId} className="person-row">
            <div className="avatar" aria-hidden="true">
              {r.user?.name.slice(0, 1)}
            </div>
            <div>
              <h2>{r.user?.name}</h2>
              <p>{r.user?.bio}</p>
              <p>
                <strong>Skills:</strong> {r.user?.skills || "Not specified"}
              </p>
              <p>
                <strong>Interests:</strong>{" "}
                {r.user?.interests || "Not specified"}
              </p>
              <div className="tags">
                {r.modes.map((m) => (
                  <Badge key={m}>{m}</Badge>
                ))}
                {r.invitations && (
                  <Badge tone="green">Open to invitations</Badge>
                )}
                <Badge>{r.venue}</Badge>
              </div>
            </div>
          </article>
        ))
      ) : (
        <Empty title="No matching people">
          Directory participation is opt-in. Try another search, or enable your
          own directory profile.
        </Empty>
      )}
      <p>
        Invite someone from your project's team section. They must accept before
        joining.
      </p>
    </>
  );
}
function Schedule({ event }: { event: Event }) {
  const { data, run } = usePlatform();
  const [query, setQuery] = useState("");
  const [mine, setMine] = useState(false);
  const admin =
    data?.user &&
    (data.user.admin ||
      data.roles.some(
        (r) =>
          r.userId === data.user?.id &&
          r.eventId === event.id &&
          r.role === "organizer",
      ));
  const sessions =
    data?.sessions
      .filter(
        (s) =>
          s.eventId === event.id &&
          s.title.toLowerCase().includes(query.toLowerCase()) &&
          (!mine || data.rsvps.some((r) => r.sessionId === s.id)),
      )
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt)) ?? [];
  const registered = data?.registrations.some(
    (r) =>
      r.eventId === event.id &&
      r.userId === data.user?.id &&
      r.status === "confirmed",
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Event schedule</h1>
          <p>
            Every deadline refers to the same instant across your dashboard,
            editor and receipt.
          </p>
        </div>
        <a
          className="button secondary"
          href={`/api/events/${event.id}/calendar`}
        >
          Export calendar
        </a>
      </div>
      <section>
        <h2>Key windows</h2>
        <div className="timeline">
          {Object.entries(event.windows).map(([key, value]) => (
            <div className="timeline-row" key={key}>
              <h3>{key}</h3>
              <div>
                <span>
                  Opens{" "}
                  <DateLabel value={value.opensAt} timezone={event.timezone} />
                </span>
                <span>
                  Closes{" "}
                  <DateLabel value={value.closesAt} timezone={event.timezone} />
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="section">
        <h2>Workshops & sessions</h2>
        <div className="filters">
          <label className="field">
            Search schedule
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={mine}
              onChange={(e) => setMine(e.target.checked)}
            />
            My RSVPs only
          </label>
        </div>
        {sessions.length ? (
          sessions.map((s) => {
            const rsvp = data?.rsvps.find((r) => r.sessionId === s.id);
            return (
              <article className="session-row" key={s.id}>
                <div className="section-heading">
                  <h3>{s.title}</h3>
                  <Badge>
                    {s.cancelled
                      ? "Cancelled"
                      : Date.now() >= Date.parse(s.endsAt)
                        ? "Past"
                        : "Scheduled"}
                  </Badge>
                </div>
                <p className="prose">{s.description}</p>
                <p>
                  <DateLabel value={s.startsAt} timezone={event.timezone} />{" "}
                  &ndash;{" "}
                  <DateLabel value={s.endsAt} timezone={event.timezone} />
                </p>
                <p>
                  {s.location} / {s.confirmed}/{s.capacity} confirmed /{" "}
                  {s.waiting} waitlisted
                </p>
                <div className="actions">
                  {s.url && (
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      Session joining link
                    </a>
                  )}
                  {rsvp && <Badge tone="green">You are {rsvp.status}</Badge>}
                  {registered &&
                    !s.cancelled &&
                    Date.now() < Date.parse(s.startsAt) &&
                    event.status === "published" && (
                      <Action
                        secondary
                        command={{
                          type: "session.rsvp",
                          sessionId: s.id,
                          attending: !rsvp,
                        }}
                      >
                        {rsvp
                          ? "Cancel RSVP"
                          : s.confirmed >= s.capacity
                            ? "Join waitlist"
                            : "Reserve a place"}
                      </Action>
                    )}
                </div>
                {admin && (
                  <details>
                    <summary>Edit or cancel session</summary>
                    <SessionForm event={event} session={s} />
                  </details>
                )}
              </article>
            );
          })
        ) : (
          <Empty title="No sessions match">
            Milestones remain visible above. Organizers can add workshops and
            side events.
          </Empty>
        )}
      </section>
      {admin && event.status !== "archived" && (
        <section className="section">
          <h2>Add a session</h2>
          <SessionForm event={event} />
        </section>
      )}
      <p className="muted">
        Calendar exports are snapshots, not subscriptions. Export again after
        schedule changes. Cancellation promotes the earliest eligible waitlisted
        participant atomically.
      </p>
    </>
  );
}
function SessionForm({
  event,
  session,
}: {
  event: Event;
  session?: NonNullable<
    ReturnType<typeof usePlatform>["data"]
  >["sessions"][number];
}) {
  const { run } = usePlatform();
  return (
    <Form
      submit={session ? "Save session" : "Add session"}
      onSubmit={(f) =>
        run({
          type: "session.save",
          eventId: event.id,
          sessionId: session?.id,
          version: session?.version ?? 0,
          title: field(f, "title"),
          description: field(f, "description"),
          startsAt: instant(f, "startsAt"),
          endsAt: instant(f, "endsAt"),
          location: field(f, "location"),
          url: field(f, "url"),
          capacity: number(f, "capacity"),
          cancelled: checked(f, "cancelled"),
        })
      }
    >
      <Input
        name="title"
        label="Session title"
        value={session?.title}
        required
      />
      <Textarea
        name="description"
        label="Session description"
        value={session?.description}
        rows={3}
      />
      <div className="form-grid">
        <Input
          name="startsAt"
          label="Session start (your local time)"
          type="datetime-local"
          value={localDateInput(
            session?.startsAt ?? new Date(Date.now() + 86400000).toISOString(),
          )}
          required
        />
        <Input
          name="endsAt"
          label="Session end (your local time)"
          type="datetime-local"
          value={localDateInput(
            session?.endsAt ?? new Date(Date.now() + 90000000).toISOString(),
          )}
          required
        />
      </div>
      <Input
        name="location"
        label="Location or format"
        value={session?.location ?? "Online"}
        required
      />
      <Input
        name="url"
        label="Joining link (HTTPS, registered people only)"
        value={session?.url}
        type="url"
        maxLength={2000}
      />
      <Input
        name="capacity"
        label="Session capacity"
        value={session?.capacity ?? 20}
        type="number"
        required
      />
      <Check name="cancelled" value={session?.cancelled}>
        Mark this session cancelled
      </Check>
    </Form>
  );
}
function Surveys({ event }: { event: Event }) {
  const { data, run } = usePlatform();
  const admin =
    data?.user &&
    (data.user.admin ||
      data.roles.some(
        (r) =>
          r.eventId === event.id &&
          r.userId === data.user?.id &&
          r.role === "organizer",
      ));
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Event feedback</h1>
          <p>
            These surveys are identified, not anonymous. Authorized organizers
            can see who submitted each response.
          </p>
        </div>
      </div>
      {data?.surveys
        .filter((s) => s.eventId === event.id)
        .map((s) => (
          <section className="section" key={s.id}>
            <h2>{s.title}</h2>
            <p>
              Closes <DateLabel value={s.closesAt} timezone={event.timezone} />{" "}
              / schema v{s.version}
            </p>
            {data.responses.some(
              (r) => r.surveyId === s.id && r.userId === data.user?.id,
            ) ? (
              <p className="alert success">Your response has been submitted.</p>
            ) : Date.now() < Date.parse(s.closesAt) &&
              event.status === "published" ? (
              <Form
                submit="Submit identified response"
                onSubmit={(f) =>
                  run({
                    type: "survey.respond",
                    surveyId: s.id,
                    version: s.version,
                    answers: readAnswers(f, s.questions),
                  })
                }
              >
                <Questions questions={s.questions} />
                <p>
                  Your account identity is attached. Submission is final;
                  contact the organizer for correction requests.
                </p>
              </Form>
            ) : (
              <Badge>Survey closed</Badge>
            )}
          </section>
        ))}
      {!data?.surveys.some((s) => s.eventId === event.id) && (
        <Empty title="No surveys are open">
          The organizer will publish feedback questions here.
        </Empty>
      )}
      {admin && (
        <section className="section">
          <h2>Create an identified survey</h2>
          <Form
            submit="Publish survey"
            onSubmit={(f) =>
              run({
                type: "survey.save",
                eventId: event.id,
                version: 0,
                title: field(f, "title"),
                questions: JSON.parse(field(f, "questions")) as Question[],
                closesAt: instant(f, "closesAt"),
                published: true,
              })
            }
          >
            <Input name="title" label="Survey title" required />
            <Input
              name="closesAt"
              label="Response deadline (your local time)"
              type="datetime-local"
              value={localDateInput(
                new Date(Date.now() + 7 * 86400000).toISOString(),
              )}
              required
            />
            <QuestionBuilder name="questions" initial={[]} />
            <p>
              Questions lock after the first response. Create a new survey to
              change the schema.
            </p>
          </Form>
          <Link href={`/events/${event.id}/manage`}>
            View survey responses in event operations
          </Link>
        </section>
      )}
    </>
  );
}
