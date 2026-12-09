# Product

<!-- impeccable:product-schema 1 -->

> Provenance: the init question round was probed once and went unanswered (the user was unavailable). Facts below come from the repository (README, `docs/`, the running application) and the explicit redesign brief. Anything not stated in those sources is marked **(inferred)**.

## Platform

web

## Users

- **Participants**: employees of an organization joining a small, supervised innovation event (a hackathon-style event). They register, join or form teams by consent, work in a private project workspace, and make an official submission. **(inferred: situation is mostly desktop at work, with phone use for schedule and notifications.)**
- **Organizers and organization admins**: configure the event, registration, schedule, judging and awards; operate it live; publish results.
- **Judges and chairs**: assigned reviewers who declare conflicts, score submissions, moderate and approve awards.

## Product Purpose

Run a complete small-event lifecycle end to end: event configuration, registration and waitlists, consent-based teams, private workspaces, immutable submissions, assigned human judging, independently approved results, ideas, social features, schedules and identified surveys. Success is a fair, auditable path from an idea to a recognized outcome, without spreadsheets and chat threads holding the event together.

## Positioning

A live project workspace and an official submission are different records: editing the workspace never silently changes what judges evaluate. Humans judge, humans approve results; AI is never required and never selects winners. A product that merely lists events cannot truthfully copy that mechanism.

## Operating Context

- Authorization and commands run on the server; managed sign-in uses Entra OIDC with PKCE.
- Deployed as a container image (GHCR) on Azure Container Apps; local development uses SQLite, Azure uses versioned Blob Storage.
- Events are small and supervised. The repository states this is an operational pilot: operational/privacy gates must be completed before real participant data is collected.
- Source of product plan: `README.md` and `docs/00` to `docs/10`.

## Capabilities and Constraints

- Preserve all current functionality, routes, roles, copy that tests assert on, and accessible names.
- Pilot status: do not claim certified scale, a WCAG conformance statement, customers or compliance that the repository does not establish.
- No AI features exist in the product; do not imply any.
- Terminology to keep: event, challenge, workspace, submission, receipt, judging, assignments, results, awards, waitlist, team consent.
- Licensing: MIT (`LICENSE`); the landing page states that anyone may deploy their own platform.
- Undecided: production domain.

## Brand Commitments

- The name is **OpenInnovation** (kept).
- **Binding visual constraint from the user: a common "fjords" theme across the whole product, a new logo, and the social-graph assets (favicon, app icons, Open Graph and Twitter cards).** The brief also rejects the current generic "AI slop" look. How the theme is realized is a design decision recorded in DESIGN.md, not here.

## Evidence on Hand

- A running application with seeded synthetic local accounts for development and an e2e suite (`tests/e2e/platform.spec.ts`).
- No testimonials, customer names, metrics or case studies exist; none may be invented.
- `public/` holds only `robots.txt` before this redesign; no prior logo or brand assets existed.

## Product Principles

1. **The official record is explicit.** The interface always distinguishes working drafts from what was formally submitted, judged and published.
2. **Human decisions, visible accountability.** Show who decided what and when; never present automation as authority.
3. **Honest pilot.** Describe what exists; leave out claims of scale, certification or adoption.
4. **Every role gets a clear next move.** Each workspace opens on the one thing that role must do next.
5. **Calm under deadline pressure.** Event days are time-boxed; the interface stays legible and unhurried when it matters.

## Accessibility & Inclusion

Keyboard operable with visible focus and a skip link (asserted in e2e); responsive down to phone width without horizontal scroll (asserted in e2e); reduced-motion respected. No formal conformance level has been claimed or established. **(inferred: aim for WCAG 2.2 AA contrast and target sizes as the working bar, without claiming conformance.)**
