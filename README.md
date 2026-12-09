# OpenInnovation

**A working small-event hackathon platform, with staged delivery and explicit production gates.**

OpenInnovation supports event administration, registration and waitlists, consent-based teams, private workspaces, immutable submissions, assigned human judging, independently approved results, ideas, social features, schedules and identified surveys.

Open the [hosted pilot](https://openinnovation.salnikov.no) or start with [local setup and operations](docs/09-technical-foundation.md) and the [implemented stages and release limits](docs/10-implementation-stages.md). The documents below describe the broader product vision; they are not claims that every proposed enterprise feature is implemented.

To explore a populated catalog, [install the five-event demo dataset](test-data/README.md). It includes a read-only guided tour that lets visitors view events as a participant, judge, organizer or publisher without an account, and it re-dates itself daily.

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

Repository visibility is public and the code is released under the [MIT License](LICENSE). GHCR package visibility is configured independently and is not changed by the image-publishing workflow.

## Run your own platform

Any person or organization can fork the repository and deploy their own platform:

1. **Rehearse locally.** With Node.js 24, copy `.env.example` to `.env.local` and set `SESSION_SECRET`, then run `npm ci` and `npm run dev`. Local mode uses SQLite and five synthetic sign-in identities, so no cloud account is needed. See [local setup](docs/09-technical-foundation.md#local-rehearsal).
2. **Deploy to Azure.** The Bicep templates in `infra/` provision an Azure Container App, private versioned Blob Storage and a user-assigned managed identity. Sign-in uses your own Microsoft Entra ID app registration. See [Azure deployment](docs/09-technical-foundation.md#azure-deployment).
3. **Publish an image.** The `Publish container image` workflow builds and smoke-tests a digest-pinned image in your fork's GHCR.

Complete the operational and privacy gates in the delivery guide before collecting real participant data.

## Implementation

Next.js/React provides participant, organizer, judge/chair and organization-admin workspaces. Authorization and commands run on the server. SQLite is used only locally; Azure uses private, versioned Blob Storage with optimistic transactional writes and managed identity. Managed sign-in uses Entra OIDC with PKCE.

The production image includes FFmpeg and image sanitization. CI checks types, business invariants, persistence and browser journeys. GHCR supplies digest-pinned images to Azure Container Apps, with no ACR. Before collecting real participant data, complete the operational/privacy gates in the delivery guide; a successful deployment alone does not satisfy them.

## Design and brand

The interface follows a daylight fjord field-station theme: an original landscape, quiet neutral work surfaces, and a fixed marker for official submissions. The U-valley logo is retained. See `PRODUCT.md` for product constraints and `DESIGN.md` for tokens and interaction rules. Schibsted Grotesk is self-hosted in `src/app/fonts/` under the SIL Open Font License.

Logo, favicons, app icons, Open Graph, Twitter, GitHub social-preview, square and story images are generated from one script: run `npm run brand` to rebuild them (outputs land in `public/brand/`, `public/icons/` and `src/app/`). The optimized generated landscape is the retained input; rebuilding requires no image service. GitHub does not read the social preview from the repository, so upload `public/brand/github-social-preview.png` under the repository's Settings > Social preview.

The project-local [Unslop skill](.github/skills/unslop/SKILL.md), by Damir Sokolovsky (@heydamir), is installed from `heydamir/unslop` commit `8091f22aaf303843caf45528541f746b4767e3de` under CC BY 4.0, with its license and attribution preserved. Restart the coding-agent session to refresh skill discovery if needed. The redesign applies Unslop's ordered passes, followed by an Impeccable technical audit.

The landing page's feature gallery uses real product screenshots from the sealed demonstration package. Run `npm run screenshots` after interface changes; it uses an isolated temporary database and never modifies production data.
