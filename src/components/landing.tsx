"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";
import eventShot from "@/assets/screens/event.webp";
import judgingShot from "@/assets/screens/judging.webp";
import operationsShot from "@/assets/screens/operations.webp";
import resultsShot from "@/assets/screens/results.webp";
import submissionShot from "@/assets/screens/submission.webp";
import teamShot from "@/assets/screens/team.webp";
import workspaceShot from "@/assets/screens/workspace.webp";
import { usePlatform } from "./platform-context";

export const sourceUrl = "https://github.com/webmaxru/OpenInnovation";
const guideUrl = `${sourceUrl}/blob/main/docs/09-technical-foundation.md#azure-deployment`;

type Feature = {
  id: string;
  label: string;
  title: string;
  body: string;
  seen: string;
  image: StaticImageData;
  alt: string;
  record?: boolean;
};

// Screens come from `npm run screenshots`; keep the copy true to what they show.
const features: Feature[] = [
  {
    id: "event",
    label: "Public event page",
    title: "Publish the event before anyone registers",
    body: "One public page carries the brief, the challenges, team size, venue and every deadline. Each date switches to the visitor's own time zone in one click.",
    seen: "Seen signed out, on Demo: Night Stop Design Sprint.",
    image: eventShot,
    alt: "Public page of the Night Stop Design Sprint, with the event brief and a panel listing registration and submission deadlines, team size and venue.",
  },
  {
    id: "operations",
    label: "Event operations",
    title: "Run the whole event from one place",
    body: "Registrations, the waitlist, delegated roles, surveys and the audit history sit on one page. Every decision on a request records a reason, and the roster exports as CSV.",
    seen: "Seen as Perry Moss, organizer and judging chair, on Demo: Quiet Route Lab.",
    image: operationsShot,
    alt: "Run your event page with counts of confirmed, pending and waitlisted registrations, buttons for judging coverage and CSV export, and the registration list.",
  },
  {
    id: "workspace",
    label: "Participant workspace",
    title: "Live work and official submissions, kept apart",
    body: "Each participant sees their projects and registrations, and which project is still live work and which already has an official version.",
    seen: "Seen as Mira Vale, participant.",
    image: workspaceShot,
    alt: "Participant workspace listing two projects, one marked not submitted and one marked official version 1, followed by the participant's registrations.",
  },
  {
    id: "team",
    label: "Team project",
    title: "Build in the open with your team",
    body: "The team edits the live project, tracks readiness and manages its members. Nothing here reaches judges until the team submits an official snapshot.",
    seen: "Seen as Mira Vale, on Demo: Repair Bench Weekend.",
    image: teamShot,
    alt: "Editable project page for Bench Ticket with fields for title, primary challenge, summary, and problem, solution and evidence.",
  },
  {
    id: "submission",
    label: "Official submission",
    title: "Submit a version you can stand behind",
    body: "When the checklist passes, the team submits an immutable snapshot. Its receipt records the version, the workspace revision it froze, a receipt ID and a SHA-256 fingerprint.",
    seen: "Seen as Mira Vale, on Demo: Market Crate Relay.",
    image: submissionShot,
    alt: "Publish and submit panel with a passing submission checklist, above the official submission receipt showing version, acceptance time, receipt ID and SHA-256 hash.",
    record: true,
  },
  {
    id: "judging",
    label: "Independent judging",
    title: "Every idea gets a fair, private review",
    body: "Assigned judges score only the frozen official evidence against weighted criteria, with an evidence-based rationale. Each review stays private and independent.",
    seen: "Seen as Ari Wren, judge, on Demo: Market Crate Relay.",
    image: judgingShot,
    alt: "Judging workspace showing the official evidence for Crate Chorus with its SHA-256 hash beside the judge's independent review form with weighted criteria.",
  },
  {
    id: "results",
    label: "Approved results",
    title: "Awards released only after human approval",
    body: "The chair proposes the awards and an independent publisher approves and releases them. Each award cites its official receipt; private scores and comments stay private.",
    seen: "Seen signed out, on Demo: Market Crate Relay.",
    image: resultsShot,
    alt: "Event results page with a published version, the Best field trial award for Crate Chorus with its official receipt, and a note that private scores are not released.",
  },
];

export function LandingFeatures() {
  const { data } = usePlatform();
  const [active, setActive] = useState(features[0].id);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = features.length - 1;
    const next = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowRight: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(features[next].id);
    tabs.current[next]?.focus();
  }

  return (
    <section className="section features" aria-labelledby="features-heading">
      <div className="features-intro">
        <h2 id="features-heading">
          From the first registration to the final award
        </h2>
        <p className="section-lead">
          Real screens from this platform, captured from its fictional
          demonstration events. Choose a stop to see what each person works
          with.
        </p>
        <div
          className="feature-route"
          role="tablist"
          aria-label="Platform features"
          aria-orientation="vertical"
        >
          {features.map((feature, index) => (
            <button
              key={feature.id}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`feature-tab-${feature.id}`}
              aria-selected={active === feature.id}
              aria-controls={`feature-panel-${feature.id}`}
              tabIndex={active === feature.id ? 0 : -1}
              className={feature.record ? "record" : undefined}
              onClick={() => setActive(feature.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {feature.label}
            </button>
          ))}
        </div>
        {data?.demo && !data.demo.persona && (
          <p className="features-tour">
            <Link href="/tour">Walk through these screens yourself</Link> in the
            guided tour, no account needed.
          </p>
        )}
      </div>
      {features.map((feature, index) => (
        <div
          key={feature.id}
          className="feature-panel"
          role="tabpanel"
          id={`feature-panel-${feature.id}`}
          aria-labelledby={`feature-tab-${feature.id}`}
          hidden={active !== feature.id}
        >
          <figure>
            <div className="feature-plate">
              <Image
                src={feature.image}
                alt={feature.alt}
                loading={index === 0 ? "eager" : undefined}
                sizes="(max-width: 720px) calc(100vw - 58px), (max-width: 1050px) 64vw, 820px"
              />
            </div>
            <figcaption>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
              <p className="feature-seen">{feature.seen}</p>
            </figcaption>
          </figure>
        </div>
      ))}
    </section>
  );
}

export function OpenSource() {
  return (
    <section className="open-source" aria-labelledby="open-source-heading">
      <div className="open-source-copy">
        <h2 id="open-source-heading">Open source, and yours to run</h2>
        <p>
          OpenInnovation is MIT licensed. Any person or organization can read
          the code, adapt it and deploy their own platform for their own events.
        </p>
        <div className="actions">
          <a className="button" href={sourceUrl}>
            View the source on GitHub
          </a>
          <a className="button secondary" href={guideUrl}>
            Read the deployment guide
          </a>
        </div>
      </div>
      <ol className="open-source-route">
        <li>
          <h3>Get the code</h3>
          <p>
            Fork or clone the repository. The licence lets you use, change and
            share it, commercially or not.
          </p>
        </li>
        <li>
          <h3>Rehearse locally</h3>
          <p>
            On Node.js 24, copy <code>.env.example</code>, set a session secret
            and run <code>npm run dev</code>. Five synthetic local identities
            let you try every role without a cloud account.
          </p>
        </li>
        <li>
          <h3>Deploy your platform</h3>
          <p>
            Bicep templates provision Azure Container Apps, private versioned
            Blob Storage and a managed identity. People sign in with your
            organization&apos;s Microsoft Entra ID.
          </p>
        </li>
      </ol>
    </section>
  );
}
