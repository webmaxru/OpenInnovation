"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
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
  view: string;
  image: StaticImageData;
  alt: string;
  record?: boolean;
};

// Screens come from `npm run screenshots`. Every claim below is enforced in
// src/lib/domain.ts; keep it that way.
const features: Feature[] = [
  {
    id: "event",
    label: "Event page",
    title: "One public page per event",
    body: "The brief, challenges, team size, venue and every deadline. Dates switch between event time and the visitor's own time zone, so nobody misses a cutoff by an hour.",
    view: "Public. No sign-in needed.",
    image: eventShot,
    alt: "Public page of the Night Stop Design Sprint, with the event brief and a panel listing registration and submission deadlines, team size and venue.",
  },
  {
    id: "operations",
    label: "Operations",
    title: "Every decision has a reason on file",
    body: "Registrations, the waitlist, roles and surveys on one page. Approving or declining a request records why, the waitlist promotes itself when a place opens, and the roster exports as CSV.",
    view: "Organizer view.",
    image: operationsShot,
    alt: "Run your event page with counts of confirmed, pending and waitlisted registrations, buttons for judging coverage and CSV export, and the registration list.",
  },
  {
    id: "workspace",
    label: "Workspace",
    title: "Live or submitted, at a glance",
    body: "Each participant sees their projects and registrations, and which projects are still live work and which already have an official version.",
    view: "Participant view.",
    image: workspaceShot,
    alt: "Participant workspace listing two projects, one marked not submitted and one marked official version 1, followed by the participant's registrations.",
  },
  {
    id: "team",
    label: "Team project",
    title: "Edit freely. None of this is judged.",
    body: "The team edits the live project, sees what still blocks submission and manages its members. People join only by accepting an invitation or having their request approved.",
    view: "Team view.",
    image: teamShot,
    alt: "Editable project page for Bench Ticket with fields for title, primary challenge, summary, and problem, solution and evidence.",
  },
  {
    id: "submission",
    label: "Submission",
    title: "Submitting freezes a version",
    body: "Once the checklist passes, submitting copies the project, its media and its team into a numbered snapshot. The receipt shows the version, the revision it froze, a receipt ID and a SHA-256 hash. Later edits don't touch it; resubmitting before judging starts creates the next version.",
    view: "Team view, after submitting.",
    image: submissionShot,
    alt: "Publish and submit panel with a passing submission checklist, above the official submission receipt showing version, acceptance time, receipt ID and SHA-256 hash.",
    record: true,
  },
  {
    id: "judging",
    label: "Judging",
    title: "Judges score the frozen version, independently",
    body: "An assigned judge sees the official snapshot, scores weighted criteria and must write a rationale to finalize. Declaring a conflict removes the judge's access and their score. People judge; no model scores or ranks anything.",
    view: "Judge view.",
    image: judgingShot,
    alt: "Judging workspace showing the official evidence for Crate Chorus with its SHA-256 hash beside the judge's independent review form with weighted criteria.",
  },
  {
    id: "results",
    label: "Results",
    title: "Results need a second signature",
    body: "The chair proposes awards; a different person approves that exact version before it goes public. If any entry or review changes in between, publishing is refused until there is a fresh proposal. Each award cites its receipt, and scores stay private.",
    view: "Public, once published.",
    image: resultsShot,
    alt: "Event results page with a published version, the Best field trial award for Crate Chorus with its official receipt, and a note that private scores are not released.",
  },
];

export function LandingFeatures() {
  const { data } = usePlatform();
  const [active, setActive] = useState(features[0].id);
  const [interactive, setInteractive] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => setInteractive(true), []);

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
        <h2 id="features-heading">One event, every role</h2>
        <p className="section-lead">
          Organizers, teams, judges and the public each see their part of the
          same event, so nobody reconciles a form, a spreadsheet and a chat
          thread afterwards.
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
              disabled={!interactive}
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
            <Link href="/tour">Try each role in the read-only demo</Link>, no
            account needed.
          </p>
        )}
      </div>
      {features.map((feature) => (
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
                sizes="(max-width: 800px) calc(100vw - 48px), (max-width: 1100px) 64vw, 880px"
              />
            </div>
            <figcaption>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
              <p className="feature-view">{feature.view}</p>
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
        <h2 id="open-source-heading">Read the code. Run your own.</h2>
        <p>
          MIT licensed and self-hosted. Fork it, change what doesn&apos;t fit
          your events and deploy it to your own Azure subscription, where your
          participants&apos; data stays.
        </p>
        <div className="actions">
          <a className="button" href={sourceUrl}>
            View source on GitHub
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
            Clone or fork the repository. MIT lets you use, change and
            redistribute it, commercially too.
          </p>
        </li>
        <li>
          <h3>Run it locally</h3>
          <p>
            With Node.js 24, copy <code>.env.example</code> to{" "}
            <code>.env.local</code>, set <code>SESSION_SECRET</code>, then run{" "}
            <code>npm ci</code> and <code>npm run dev</code>. SQLite and five
            built-in test identities mean no cloud account.
          </p>
        </li>
        <li>
          <h3>Deploy to Azure</h3>
          <p>
            Bicep provisions a Container App, private versioned Blob Storage and
            a managed identity. People sign in with your organization&apos;s
            Microsoft Entra ID.
          </p>
        </li>
      </ol>
    </section>
  );
}
