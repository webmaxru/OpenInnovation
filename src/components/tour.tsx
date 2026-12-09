"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePlatform } from "./platform-context";
import { Badge, Empty } from "./ui";

// The tour is driven entirely by the installed demo package (data.demo). When
// an operator removes the package these components render nothing at all.

export function useTour() {
  const { data, reload } = usePlatform();
  const router = useRouter();
  const [starting, setStarting] = useState("");
  const [error, setError] = useState("");
  const start = async (userId: string) => {
    setStarting(userId);
    setError("");
    try {
      const response = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      sessionStorage.removeItem(stopKey(userId));
      await reload();
      router.push(result.href);
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : "The tour could not start. Reload the page and try again.",
      );
    } finally {
      setStarting("");
    }
  };
  return { demo: data?.demo ?? null, start, starting, error };
}

export async function exitTour() {
  const response = await fetch("/api/auth/logout", { method: "POST" });
  if (response.ok) window.location.assign("/");
  else window.alert("The tour could not be closed. Retry.");
}

const stopKey = (userId: string) => `oi-tour-stop:${userId}`;
const notesKey = "oi-tour-notes";

export function TourPersonas() {
  const { data } = usePlatform();
  const { demo, start, starting, error } = useTour();
  if (!demo) return null;
  const realUser = data?.user && !demo.persona ? data.user.name : "";
  return (
    <div className="tour-personas">
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      {realUser && (
        <p className="tour-caution">
          You are signed in as {realUser}. Starting the tour signs this browser
          out; sign in again when you finish.
        </p>
      )}
      {demo.personas.map((p) => {
        const current = demo.persona?.userId === p.userId;
        return (
          <div className="person-row tour-persona" key={p.userId}>
            <span className="avatar" aria-hidden="true">
              {p.name.slice(0, 1)}
            </span>
            <div>
              <h3>{p.name}</h3>
              <p className="tour-role">{p.role}</p>
              <p>{p.blurb}</p>
            </div>
            {current ? (
              <Badge tone="green">Current view</Badge>
            ) : (
              <button
                type="button"
                className="button secondary"
                disabled={!!starting}
                aria-label={`View as ${p.name}, ${p.role.toLowerCase()}`}
                onClick={() => start(p.userId)}
              >
                {starting === p.userId
                  ? "Opening..."
                  : `View as ${p.name.split(" ")[0]}`}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function TourPage() {
  const { data } = usePlatform();
  const demo = data?.demo;
  if (!demo)
    return (
      <Empty
        title="The guided tour is not available"
        href="/events"
        action="Explore events"
      >
        The demonstration package is not installed on this deployment right now.
        Published events are still open to explore.
      </Empty>
    );
  const events = data.events.filter((e) => demo.eventIds.includes(e.id));
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>See OpenInnovation from the inside</h1>
          <p>
            Choose a role and follow a short route through demonstration events
            at every stage: upcoming, open for work and completed. Every page is
            the real product, seen through that person's permissions.
          </p>
        </div>
      </div>
      <div className="event-overview">
        <section>
          <h2>Choose who to be</h2>
          <TourPersonas />
        </section>
        <aside className="event-facts">
          <h2>How the tour works</h2>
          <dl>
            <dt>Who you are</dt>
            <dd>A fictional person. Names, teams and projects are invented.</dd>
            <dt>What you can change</dt>
            <dd>
              Nothing. The tour and its events are read-only for everyone.
            </dd>
            <dt>How long it lasts</dt>
            <dd>Two hours, or until you exit the tour.</dd>
            <dt>Your own account</dt>
            <dd>
              Starting the tour signs this browser out of any account you are
              using. Sign in again afterwards.
            </dd>
          </dl>
          {events.length > 0 && (
            <>
              <h3>Demonstration events</h3>
              <ul className="tour-events">
                {events.map((e) => (
                  <li key={e.id}>
                    <Link href={`/events/${e.id}`}>{e.title}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
    </>
  );
}

// A dark-water strip under the header: who you are viewing as, the route of
// stops, and the note for the current stop.
export function TourBar() {
  const { data } = usePlatform();
  const persona = data?.demo?.persona;
  const pathname = usePathname();
  const router = useRouter();
  const [stored, setStored] = useState(0);
  const [notes, setNotes] = useState(true);
  const match = persona?.steps.findIndex((s) => s.href === pathname) ?? -1;
  useEffect(() => {
    if (!persona) return;
    if (match >= 0) sessionStorage.setItem(stopKey(persona.userId), `${match}`);
    setStored(Number(sessionStorage.getItem(stopKey(persona.userId)) ?? 0));
    setNotes(sessionStorage.getItem(notesKey) !== "hidden");
  }, [persona, match]);
  if (!persona?.steps.length) return null;
  const steps = persona.steps;
  const index = match >= 0 ? match : Math.min(stored, steps.length - 1);
  const step = steps[index];
  const next = steps[index + 1];
  const toggleNotes = () => {
    sessionStorage.setItem(notesKey, notes ? "hidden" : "shown");
    setNotes(!notes);
  };
  return (
    <section className="tour-bar" aria-label="Guided tour">
      <div className="tour-status">
        <p>
          Viewing as <strong>{persona.name}</strong>
          <span className="tour-status-role">
            , {persona.role.toLowerCase()}
          </span>
          <span className="tour-status-sep" aria-hidden="true">
            ·
          </span>
          <span>Read-only demonstration</span>
        </p>
        <div className="tour-controls">
          <button
            type="button"
            className="text-button"
            onClick={toggleNotes}
            aria-expanded={notes}
          >
            {notes ? "Hide notes" : "Show notes"}
          </button>
          <Link href="/tour">Switch view</Link>
          <button
            type="button"
            className="button secondary compact"
            onClick={exitTour}
          >
            Exit tour
          </button>
        </div>
      </div>
      <nav aria-label="Tour stops">
        <ol className="tour-route">
          {steps.map((s, i) => (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={i === match ? "step" : undefined}
                className={i === index ? "here" : undefined}
              >
                <span className="tour-stop-label">{s.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      {notes && (
        <div className="tour-note" aria-live="polite">
          {match >= 0 ? (
            <>
              <div>
                <h2>
                  <span className="tour-count">
                    Stop {index + 1} of {steps.length}
                  </span>{" "}
                  {step.title}
                </h2>
                <p>{step.body}</p>
              </div>
              <div className="tour-steps">
                {index > 0 && (
                  <button
                    type="button"
                    className="button secondary compact"
                    onClick={() => router.push(steps[index - 1].href)}
                  >
                    Back
                  </button>
                )}
                {next ? (
                  <button
                    type="button"
                    className="button compact"
                    onClick={() => router.push(next.href)}
                  >
                    Next stop
                  </button>
                ) : (
                  <Link className="button compact" href="/tour">
                    Finish and choose another view
                  </Link>
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <h2>Exploring on your own</h2>
                <p>
                  Look around freely; everything stays read-only. Return to the
                  route whenever you like.
                </p>
              </div>
              <div className="tour-steps">
                <button
                  type="button"
                  className="button compact"
                  onClick={() => router.push(step.href)}
                >
                  Back to stop {index + 1}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
