# OpenInnovation

**Stage 1: product and solution planning. The initial technical foundation is now implemented.**

OpenInnovation is a proposed independently branded platform for running hackathons and innovation programs: discover an event, register, form a team, develop an idea, submit a project, judge it fairly, and publish results.

The plan is informed by a signed-in participant walkthrough of [Innovation Studio](https://innovation-studio.microsoft.com/) on **8 December 2026** using desktop Computer Use. Participant screens and accessible help were examined. Organizer, administrator, and judge interfaces were not accessible; their designs are explicit proposals, not claims about the reference implementation.

## Read the plan

| Document | What it answers |
|---|---|
| [Research evidence and coverage](docs/00-research-evidence.md) | What was actually observed, what help describes, what remains unknown |
| [Product scope and feature requirements](docs/01-product-requirements.md) | What to build, why, priorities, and feature-level acceptance criteria |
| [Participant experience](docs/02-participant-ux.md) | Navigation, screen layouts, forms, team formation, submission, and recovery |
| [Organizer and admin experience](docs/03-admin-ux.md) | Event setup, configuration, operations, moderation, judging setup, and reporting |
| [Judge and chair experience](docs/04-judge-ux.md) | Assignments, conflicts, scoring, moderation, ties, and awards |
| [Domain model, permissions, and lifecycle](docs/05-domain-permissions-lifecycle.md) | Entities, states, authorization, deadlines, snapshots, and invariants |
| [Architecture, integrations, and quality](docs/06-architecture-and-quality.md) | Proposed implementation, interfaces, security, accessibility, and operational targets |
| [Delivery backlog and verification](docs/07-delivery-and-verification.md) | Dependency-aware epics, release gates, estimates, and acceptance scenarios |
| [Decisions, assumptions, and risks](docs/08-decisions-and-risks.md) | Recommended defaults, intentional differences, unresolved decisions, and discovery gaps |

## Recommended delivery strategy

Build a **complete small-event lifecycle first**, rather than a large participant catalog with no way to administer or judge it. The first operational release must support event configuration, registration, project teams, validated immutable submissions, assigned human judging, and controlled results publication.

Then extend to ideas, advanced discovery, mentoring, side events, surveys, organizational integrations, and an optional AI assistant. AI is not a prerequisite for any essential workflow and must never select winners autonomously.

The central design rule is:

> A live project workspace and an official submission are different records. Editing the workspace must not silently change what judges evaluate.

## Evidence notation

- **O - Observed:** visible in the participant UI. A visible control does not prove its server behavior.
- **D - Documented:** described in accessible platform help or event information, but not executed.
- **P - Proposed:** an OpenInnovation design decision or inference, including every admin and judge screen.
- **U - Unverified:** inaccessible, disabled, not exercised, or dependent on an unknown configuration.

Detailed field limits, scoring formulas, service levels, timelines, and implementation technologies are **proposals**, unless a document explicitly says otherwise.

## Scope and information handling

This repository contains original requirements and abstracted interaction patterns, not a copy of the reference product's code, branding, page prose, or proprietary assets. It intentionally excludes participant identities, project content, internal links, record identifiers, screenshots, recordings, credentials, and exports from the signed-in environment.

The walkthrough did not submit forms, change profile or registration values, send invitations or messages, react to content, upload media, or change submissions. Ordinary navigation may generate the reference platform's own viewing telemetry. The browser was returned to the event's starting information page.

Repository visibility is public. The name OpenInnovation does not itself select an open-source license; licensing is a separate decision. GHCR package visibility is configured independently and is not changed by the image-publishing workflow.

## Technical foundation

The repository now includes a small Next.js application, a health endpoint, a production Docker image, CI checks, GHCR image publishing, and an Azure Container Apps Bicep template. The Azure template scales the web app to zero while idle and deliberately does not provision Azure Container Registry, a database, or other billable data services.

This is not yet a usable event platform and must not be used with real participant data. Local setup, Azure deployment, remaining security and data-service work, and idle-cost tradeoffs are documented in [the technical foundation](docs/09-technical-foundation.md).
