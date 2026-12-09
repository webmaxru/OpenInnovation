"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Event } from "@/lib/model";
import { BrandMark, FjordChart } from "./brand";
import { Community } from "./community";
import { Competition } from "./competition";
import { EventAdmin, EventEditor, OrganizationAdmin } from "./event-admin";
import { Participant, ProjectPage } from "./participant";
import { PlatformProvider, usePlatform } from "./platform-context";
import { exitTour, TourBar, TourPage, TourPersonas } from "./tour";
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
  Textarea,
} from "./ui";

const eventTabs = [
  ["", "Overview"],
  ["projects", "Projects"],
  ["ideas", "Ideas"],
  ["people", "People"],
  ["schedule", "Schedule"],
  ["surveys", "Surveys"],
  ["results", "Results"],
] as const;
export default function Platform() {
  return (
    <PlatformProvider>
      <Shell />
    </PlatformProvider>
  );
}
function Shell() {
  const { data, error, notice, reload } = usePlatform();
  const pathname = usePathname();
  const parts = pathname.split("/").filter(Boolean);
  const [menuOpen, setMenuOpen] = useState(false);
  const event =
    parts[0] === "events"
      ? data?.events.find((e) => e.id === parts[1])
      : undefined;
  const privileged =
    !!event &&
    !!data?.user &&
    (data.user.admin ||
      data.roles.some(
        (r) =>
          r.eventId === event.id &&
          r.userId === data.user?.id &&
          ["organizer", "chair", "publisher"].includes(r.role),
      ));
  const judge =
    !!event &&
    data?.roles.some(
      (r) =>
        r.eventId === event.id &&
        r.userId === data.user?.id &&
        ["judge", "chair", "publisher"].includes(r.role),
    );
  const demoEvent = !!event && !!data?.demo?.eventIds.includes(event.id);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header">
        <Link className="wordmark" href="/">
          <BrandMark size={34} />
          OpenInnovation
        </Link>
        <button
          className="menu-toggle button secondary"
          type="button"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          Menu
        </button>
        <nav
          className={`global-nav ${menuOpen ? "expanded" : ""}`}
          aria-label="Main"
        >
          <Link
            href="/events"
            aria-current={parts[0] === "events" ? "page" : undefined}
          >
            Explore events
          </Link>
          {data?.user && (
            <>
              <Link
                href="/dashboard"
                aria-current={parts[0] === "dashboard" ? "page" : undefined}
              >
                My workspace
              </Link>
              <Link
                href="/notifications"
                aria-current={parts[0] === "notifications" ? "page" : undefined}
              >
                Inbox
                {data.notifications.some((n) => !n.read) && (
                  <span
                    className="unread-dot"
                    role="img"
                    aria-label="Unread notifications"
                  />
                )}
              </Link>
              <Link
                href="/profile"
                aria-current={parts[0] === "profile" ? "page" : undefined}
              >
                {data.user.name}
              </Link>
            </>
          )}
          {data?.user?.admin && (
            <Link
              href="/admin"
              aria-current={parts[0] === "admin" ? "page" : undefined}
            >
              Organization
            </Link>
          )}
          {data?.demo && !data.demo.persona && (
            <Link
              href="/tour"
              aria-current={parts[0] === "tour" ? "page" : undefined}
            >
              Take the tour
            </Link>
          )}
          {!data?.user ? (
            <Link href="/login" className="button compact">
              Sign in
            </Link>
          ) : data.demo?.persona ? (
            <button className="text-button" type="button" onClick={exitTour}>
              Exit tour
            </button>
          ) : (
            <button
              className="text-button"
              type="button"
              onClick={async () => {
                const response = await fetch("/api/auth/logout", {
                  method: "POST",
                });
                if (response.ok) window.location.assign("/");
                else window.alert("Sign-out failed. Retry.");
              }}
            >
              Sign out
            </button>
          )}
        </nav>
      </header>
      <TourBar />
      <div
        className={
          event
            ? "app-layout"
            : parts.length === 0
              ? "single-layout landing-layout"
              : "single-layout"
        }
      >
        {event && (
          <aside className="event-sidebar">
            <Link href="/events" className="back-link">
              All events
            </Link>
            <h2>{event.title}</h2>
            <Badge>{event.status}</Badge>
            {demoEvent && <Badge tone="demo">Demo</Badge>}
            <nav aria-label="Event">
              {eventTabs.map(([path, label]) => (
                <Link
                  key={path}
                  href={`/events/${event.id}${path ? `/${path}` : ""}`}
                  aria-current={(parts[2] ?? "") === path ? "page" : undefined}
                >
                  {label}
                </Link>
              ))}
              {judge && (
                <Link
                  href={`/events/${event.id}/judging`}
                  aria-current={parts[2] === "judging" ? "page" : undefined}
                >
                  Judging
                </Link>
              )}
              {privileged && (
                <Link
                  href={`/events/${event.id}/manage`}
                  aria-current={parts[2] === "manage" ? "page" : undefined}
                >
                  Manage event
                </Link>
              )}
            </nav>
            {demoEvent ? (
              <p className="sidebar-note">
                A demonstration event: the people and records are fictional and
                read-only for everyone.{" "}
                {!data?.demo?.persona && (
                  <Link href="/tour">See it from the inside.</Link>
                )}
              </p>
            ) : (
              <p className="sidebar-note">
                Live work and official submissions are separate. Judges review
                only your submitted version.
              </p>
            )}
          </aside>
        )}
        <main id="main" className="main-content">
          {(error || notice) && (
            <div
              className={error ? "alert error" : "alert success"}
              role={error ? "alert" : "status"}
            >
              {error || notice}
              {error && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => reload().catch(() => undefined)}
                >
                  Refresh view
                </button>
              )}
            </div>
          )}
          {!data && !error && (
            <p role="status" className="loading">
              Loading your innovation workspace...
            </p>
          )}
          <Routes parts={parts} event={event} />
        </main>
      </div>
      <footer className="app-footer">
        <span>OpenInnovation</span>
        <Link href="/privacy">Privacy & participation</Link>
        <span>Build together. Submit with confidence.</span>
      </footer>
    </>
  );
}
function Routes({ parts, event }: { parts: string[]; event?: Event }) {
  const { data } = usePlatform();
  if (parts.length === 0) return <Landing />;
  if (parts[0] === "login") return <Login />;
  if (parts[0] === "privacy")
    return (
      <section className="reading">
        <h1>Privacy & participation</h1>
        <p>
          Profiles are private until you opt into the event directory. Private
          project drafts are visible only to their teams. Judges see only
          assigned official submissions; community reactions never affect
          judging scores.
        </p>
        <h2>Your information</h2>
        <p>
          Registration answers and identified survey responses are visible to
          you and authorized event organizers. Official submission snapshots
          preserve the content, media and team at submission time. Withdrawing
          does not erase that audit evidence.
        </p>
        <h2>Retention and support</h2>
        <p>
          This deployment is for a controlled pilot. Before collecting real
          participant data, the operator must publish the organization-specific
          privacy notice, retention schedule, lawful basis, contact and appeal
          process. Do not upload sensitive or regulated data. Contact the
          organizer shown on each event to request access correction or data
          removal.
        </p>
        <h2>External links</h2>
        <p>
          Repository and demo links can change outside this service and are not
          preserved evidence. Upload processed media when an immutable copy is
          required.
        </p>
      </section>
    );
  if (!data) return null;
  if (parts[0] === "tour") return <TourPage />;
  if (parts[0] === "events" && !parts[1]) return <EventList />;
  if (parts[0] === "events" && parts[1] === "new")
    return data.user?.admin ? <EventEditor /> : <Denied />;
  if (
    !data.user &&
    ["dashboard", "profile", "admin", "notifications"].includes(parts[0])
  )
    return <Denied />;
  if (parts[0] === "dashboard") return <Dashboard />;
  if (parts[0] === "profile") return <Profile />;
  if (parts[0] === "notifications") return <Notifications />;
  if (parts[0] === "admin")
    return data.user?.admin ? <OrganizationAdmin /> : <Denied />;
  if (!event)
    return (
      <Empty title="Page not found">
        This page may be private, removed or unavailable to your account.
      </Empty>
    );
  const tab = parts[2] ?? "";
  if (tab === "manage") return <EventAdmin event={event} />;
  if (tab === "judging" || tab === "results")
    return <Competition event={event} tab={tab} />;
  if (["ideas", "people", "schedule", "surveys"].includes(tab))
    return <Community event={event} tab={tab} />;
  if (tab === "projects" && parts[3])
    return <ProjectPage event={event} projectId={parts[3]} />;
  return <Participant event={event} tab={tab} />;
}
export function Denied() {
  const { data } = usePlatform();
  return (
    <Empty
      title={data?.user ? "Access is not available" : "Sign in to take part"}
      href={data?.user ? "/events" : "/login"}
      action={data?.user ? "Explore events" : "Sign in"}
    >
      Use an active account with access to this event. If you need a role,
      contact the organizer.
    </Empty>
  );
}
function Landing() {
  const { data } = usePlatform();
  return (
    <>
      <section className="landing-hero">
        <div className="hero-copy">
          <h1>Ideas deserve a fair path to impact.</h1>
          <p>
            Find your challenge. Build with your team. Turn a promising idea
            into a submission you can stand behind.
          </p>
          <div className="actions">
            <Link className="button" href="/events">
              Explore events
            </Link>
            <Link
              className="button secondary"
              href={data?.user ? "/dashboard" : "/login"}
            >
              Open my workspace
            </Link>
          </div>
          {data?.demo && !data.demo.persona && (
            <p className="hero-tour">
              <Link href="/tour">Take the guided tour</Link>, no account needed.
            </p>
          )}
        </div>
        <FjordChart />
      </section>
      <section className="lifecycle" aria-label="Event lifecycle">
        <div>
          <h2>Find your people</h2>
          <p>Register, explore challenges and form a team with consent.</p>
        </div>
        <div>
          <h2>Make it real</h2>
          <p>
            Keep working freely. Submit an immutable version when you are ready.
          </p>
        </div>
        <div>
          <h2>Give every idea a fair review</h2>
          <p>Assigned judges, clear criteria and human-approved results.</p>
        </div>
      </section>
      {data?.demo && (
        <section
          className="section tour-section"
          aria-labelledby="tour-heading"
        >
          <div className="section-heading">
            <h2 id="tour-heading">See an event from every side</h2>
            <Link href="/tour">How the tour works</Link>
          </div>
          <p className="section-lead">
            Step into a fictional participant, judge, organizer or results
            publisher and walk through demonstration events that are upcoming,
            open and completed. Nothing you do there changes a record.
          </p>
          <TourPersonas />
        </section>
      )}
      <section className="section">
        <div className="section-heading">
          <h2>Find your next challenge</h2>
          <Link href="/events">All events</Link>
        </div>
        {data &&
          (data.events.length ? (
            <EventRows events={realFirst(data.events, data.demo).slice(0, 3)} />
          ) : (
            <Empty title="The next event starts here">
              Organizers can sign in to create and publish the first event.
              Published public events will appear here.
            </Empty>
          ))}
      </section>
    </>
  );
}
// Demonstration events stay visible but never crowd out real ones.
function realFirst(events: Event[], demo?: { eventIds: string[] } | null) {
  const ids = new Set(demo?.eventIds ?? []);
  return [
    ...events.filter((e) => !ids.has(e.id)),
    ...events.filter((e) => ids.has(e.id)),
  ];
}
function EventRows({ events }: { events: Event[] }) {
  const { data } = usePlatform();
  return (
    <div className="event-list">
      {events.map((event) => (
        <Link className="event-row" href={`/events/${event.id}`} key={event.id}>
          <div>
            <Badge>{event.status}</Badge>
            {data?.demo?.eventIds.includes(event.id) && (
              <Badge tone="demo">Demo</Badge>
            )}
            <h3>{event.title}</h3>
            <p>{event.summary}</p>
          </div>
          <div className="event-date">
            <span>Submission closes</span>
            <DateLabel value={event.windows.submission.closesAt} />
            <strong>
              View event <span aria-hidden="true">&rarr;</span>
            </strong>
          </div>
        </Link>
      ))}
    </div>
  );
}
function EventList() {
  const { data } = usePlatform();
  const [query, setQuery] = useState("");
  const events = realFirst(
    data?.events.filter((e) =>
      `${e.title} ${e.summary}`.toLowerCase().includes(query.toLowerCase()),
    ) ?? [],
    data?.demo,
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Explore events</h1>
          <p>Find a problem worth solving, and people to solve it with.</p>
        </div>
        {data?.user?.admin && (
          <Link className="button" href="/events/new">
            Create event
          </Link>
        )}
      </div>
      <label className="search">
        Search events
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title or topic"
        />
      </label>
      {events.length ? (
        <EventRows events={events} />
      ) : (
        <Empty title="No events match">
          Try another search, or return after an organizer publishes an event.
        </Empty>
      )}
    </>
  );
}
function Dashboard() {
  const { data } = usePlatform();
  if (!data?.user) return null;
  const projects = data.projects.filter((p) => p.isMember);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Your next move</h1>
          <p>
            Welcome back, {data.user.name}. Keep your live work and official
            submissions in view.
          </p>
        </div>
        <Link href="/events" className="button secondary">
          Find an event
        </Link>
      </div>
      <section className="section">
        <h2>Your projects</h2>
        {projects.length ? (
          <div className="project-list">
            {projects.map((p) => {
              const snapshot = data.snapshots.find(
                (s) => s.id === p.officialSnapshotId,
              );
              return (
                <Link
                  key={p.id}
                  className="project-row"
                  href={`/events/${p.eventId}/projects/${p.id}`}
                >
                  <div>
                    <h3>{p.content.title}</h3>
                    <p>
                      {p.content.summary ||
                        "Add a summary to bring your project to life."}
                    </p>
                  </div>
                  <div>
                    <Badge>
                      {snapshot
                        ? `Official v${snapshot.number}`
                        : "Not submitted"}
                    </Badge>
                    {snapshot && snapshot.projectVersion !== p.version && (
                      <p className="warning-text">
                        Live work differs from the official version.
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <Empty
            title="Your workspace is ready"
            href="/events"
            action="Explore events"
          >
            Register for an event, then create a project or join a team.
          </Empty>
        )}
      </section>
      <section className="section">
        <h2>Registrations</h2>
        {data.registrations.length ? (
          data.registrations.map((r) => (
            <div className="list-row" key={r.id}>
              <Link href={`/events/${r.eventId}`}>
                {data.events.find((e) => e.id === r.eventId)?.title}
              </Link>
              <Badge>{r.status}</Badge>
            </div>
          ))
        ) : (
          <p>No registrations yet.</p>
        )}
      </section>
      <section className="section">
        <h2>Pending team actions</h2>
        {data.relationships
          .filter((r) => r.state === "pending")
          .map((r) => (
            <div key={r.id} className="list-row">
              <div>
                <strong>Team {r.kind}</strong>
                <p>
                  Expires <DateLabel value={r.expiresAt} />
                </p>
              </div>
              <div className="actions">
                {(r.kind === "invitation" && r.userId === data.user?.id) ||
                r.kind === "request" ? (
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
          ))}
      </section>
    </>
  );
}
function Profile() {
  const { data, run } = usePlatform();
  const user = data?.user;
  if (!user) return null;
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Your profile</h1>
          <p>
            Only your display name is shown to teammates. Directory details are
            shared only when you opt in.
          </p>
        </div>
      </div>
      <Form
        submit="Save profile"
        onSubmit={(f) =>
          run({
            type: "profile.save",
            name: field(f, "name"),
            skills: field(f, "skills"),
            interests: field(f, "interests"),
            bio: field(f, "bio"),
            directory: checked(f, "directory"),
          })
        }
      >
        <Input
          name="name"
          label="Display name"
          value={user.name}
          required
          maxLength={120}
        />
        <Input name="skills" label="Skills" value={user.skills} />
        <Input name="interests" label="Interests" value={user.interests} />
        <Textarea
          name="bio"
          label="About you"
          value={user.bio}
          maxLength={2000}
        />
        <Check name="directory" value={user.directory}>
          Show my skills, interests and bio in directories of events where I
          have a confirmed registration.
        </Check>
      </Form>
    </>
  );
}
function Notifications() {
  const { data } = usePlatform();
  if (!data) return null;
  return (
    <>
      <h1>Your inbox</h1>
      {data.notifications.length ? (
        <div className="section">
          {data.notifications.map((n) => (
            <div className={`notification ${n.read ? "read" : ""}`} key={n.id}>
              <div>
                <Link href={n.href}>{n.text}</Link>
                <small>
                  <DateLabel value={n.at} />
                </small>
              </div>
              {!n.read && (
                <Action
                  secondary
                  command={{ type: "notification.read", notificationId: n.id }}
                >
                  Mark read
                </Action>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Empty title="You are all caught up">
          Registration updates, team requests and submission receipts will
          appear here.
        </Empty>
      )}
    </>
  );
}
function Login() {
  const loginError = useSearchParams().get("error");
  const [accounts, setAccounts] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState("");
  const router = useRouter();
  const { data, reload } = usePlatform();
  useEffect(() => {
    fetch("/api/auth/config")
      .then(async (r) => {
        if (!r.ok) throw new Error("Sign-in configuration is unavailable.");
        const config = await r.json();
        setAccounts(config.accounts);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  return (
    <div className="sign-in-layout">
      <section className="sign-in">
        <h1>A place for your next idea.</h1>
        <p>
          Use your organization account to join events, build with a team, or
          run your innovation program.
        </p>
        {loginError && (
          <p role="alert">
            {loginError === "expired"
              ? "Your sign-in attempt expired or is no longer valid. Continue with Microsoft to start a fresh sign-in."
              : "Microsoft sign-in could not be completed. Try again, or contact the platform operator if this continues."}
          </p>
        )}
        <a className="button" href="/api/auth/login">
          Continue with Microsoft
        </a>
        {error && <p role="alert">{error}</p>}
        {data?.demo && !data.demo.persona && (
          <p className="sign-in-tour">
            Just looking? <Link href="/tour">Take the guided tour</Link>, no
            account needed.
          </p>
        )}
        {accounts.length > 0 && (
          <div className="local-accounts">
            <h2>Local rehearsal accounts</h2>
            <p>
              Synthetic identities for local development only. These controls
              are disabled in production.
            </p>
            {accounts.map((a) => (
              <button
                key={a.id}
                className="button secondary"
                type="button"
                onClick={async () => {
                  try {
                    const response = await fetch("/api/auth/local", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ userId: a.id }),
                    });
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.error);
                    await reload();
                    router.push("/dashboard");
                  } catch (e) {
                    setError(
                      e instanceof Error ? e.message : "Sign-in failed.",
                    );
                  }
                }}
              >
                {a.name}
              </button>
            ))}
          </div>
        )}
      </section>
      <div className="sign-in-panel">
        <FjordChart />
      </div>
    </div>
  );
}
