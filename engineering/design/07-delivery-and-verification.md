# Delivery backlog and verification

This backlog guides the implementation beyond the initial technical foundation. Priorities refer to [the feature catalog](01-product-requirements.md). Estimates are initial planning ranges and must be revised after prototype and technical spikes.

## Release boundaries

### R0: design and technical foundations

Approve audience, identity, hosting, privacy, submission policy, judging policy and pilot scale. Prototype the critical participant/admin/judge journeys using synthetic data. Prove managed sign-in, scoped authorization, media processing and durable snapshot transactions.

**Exit:** agreed decision log; usable prototypes; runnable technical spikes; testable invariants; no unresolved launch-blocking legal/identity/residency decisions.

### R1: complete operational pilot

Deliver a small but complete event:

- Organization/event setup, content and independent capability windows.
- Managed sign-in, profile basics and deterministic registration.
- Project authoring, team invitations/requests and basic discovery.
- Uploaded demo/cover media, validation and accessible transcript/caption path.
- Readiness, official submit/resubmit/withdraw, durable receipt and closure.
- Admin registration/submission support, audit and controlled exceptions.
- Manual judge assignments, conflicts, rubric, review drafts/finalization and quorum.
- Award recommendation, approval, embargo and publication.
- Essential notifications, accessibility, backup/recovery and operational monitoring.

The pilot can omit ideas, social reactions, advanced facets, native mentoring bookings, side-event RSVP, survey builder, Teams provisioning and AI. It cannot omit administration or judging and still claim to be an operational hackathon platform.

### R2: participant-experience parity

Add ideas, richer discovery, people/advisor directories, social activity, full profile tabs, schedule/calendar refinements, side events with RSVP/waitlist, surveys, registration approval/capacity, advanced forms, reusable event templates, automated transcription, optional deadline auto-submission and richer reporting.

### R3: enterprise and assistant extensions

Only after stable deterministic workflows: Teams/directory integration, multi-organization operations, custom domains, sophisticated assignment assistance, webhooks, multi-round competitions, read-only AI and then confirmed AI-assisted actions.

Public marketplace, public voting, prize payments and monetization remain separate product decisions, not hidden parity requirements.

## Dependency map

```mermaid
flowchart LR
  F[Identity, scope, design system, audit] --> E[Event configuration and registration]
  E --> W[Projects, teams and media]
  W --> S[Readiness and immutable submission]
  E --> J[Rubric and judge administration]
  S --> J
  J --> R[Review, moderation and approved results]
  F --> O[Telemetry, recovery and release tooling]
  R --> P[Full pilot rehearsal]
  O --> P
  P --> X[Parity features]
  P --> I[Optional integrations and AI]
```

Independent UI/design and infrastructure work can run in parallel. Do not start judging against a provisional mutable project model and plan to repair immutability later.

## Implementation backlog

Effort labels are relative: **S** is a focused slice, **M** is several interacting slices, **L** is a cross-cutting feature. They are not promised durations.

| ID | Priority / effort | Deliverable | Dependencies | Acceptance outcome |
|---|---|---|---|---|
| B01 | R0 / M | Decision log, information architecture, critical prototypes | None | Participant can distinguish live and official versions; organizer/judge journeys reviewed |
| B02 | P0 / L | Managed identity, organization/event scope and role grants | B01 | Cross-scope negative tests pass; no client-supplied privilege |
| B03 | P0 / M | Design system, shell, responsive navigation and common states | B01 | Keyboard/screen-reader path through shell, dialogs and forms |
| B04 | P0 / L | Event setup, policy versions, capability windows and CMS | B02, B03 | Admin publishes a valid event without code/database changes |
| B05 | P0 / M | Profile basics, registration draft/commit/withdraw and consent | B04 | Correct status, idempotent commit and last-owner-safe withdrawal |
| B06 | P0 / L | Project drafts, publishing, versioned editor and basic discovery | B04, B05 | Private drafts isolated; concurrent edits recoverable |
| B07 | P0 / L | Upload/scan/transcode and immutable media references | B02, B06 | Invalid/unfinished media rejected; accessible playback path |
| B08 | P0 / M | Team invitations, requests, roles and ownership transfer | B05, B06 | Membership races and last-owner checks enforced transactionally |
| B09 | P0 / M | Primary/secondary challenges, venues and eligibility rules | B04, B06 | Configured cardinality and eligibility correctly enforced |
| B10 | P0 / L | Readiness, snapshot submit/resubmit/withdraw and receipts | B07, B08, B09 | Immutable judged content; duplicate retries safe; exact cutoff enforced |
| B11 | P0 / M | Dashboard, notification inbox and transactional email | B05, B08, B10 | Correct next actions and receipt recovery despite email failure |
| B12 | P0 / M | Admin operational queues, moderation basics and exceptions | B04, B10 | Reasoned overrides, clear partial failures and audit trail |
| B13 | P0 / M | Rubric versions, judge appointment and manual assignment | B04, B10 | Conflict-free scope, locked rubric and assignment uniqueness |
| B14 | P0 / L | Judge workbench, scoring drafts/finalize and coverage | B07, B13 | Correct snapshot, complete scores, no peer-score leakage |
| B15 | P0 / M | Chair moderation, deterministic aggregation and tie workflow | B14 | Missing reviews remain missing; revisions and exclusions auditable |
| B16 | P0 / M | Award definition, approval, embargo and publication | B15 | Exact-version approval, no pre-release disclosure |
| B17 | P0 / L | Shared observability, durable jobs, backups, security and delivery tooling | B02; integrated continuously with B04-B16 | Restore/reconciliation and fault handling satisfy launch policy |
| B18 | P0 / L | End-to-end synthetic event and pilot hardening | B03-B17 | All R1 gates passed before real users |
| B19 | P1 / M | Ideas and consent-based collaboration/project conversion | B06, B08 | No accidental judging entry or consent transfer |
| B20 | P1 / L | Advanced facets, people/advisors and skill matching | B05, B06, B09 | Explainable matches, private-field and count isolation |
| B21 | P1 / M | Likes, bookmarks, comments, mentions and activity | B06, B11, B12 | Social signals separated from judging; moderation propagates |
| B22 | P1 / L | Agenda/calendar, side events, RSVP and waitlists | B04, B05, B11 | Correct timezone and atomic last-place allocation |
| B23 | P1 / L | Advanced registration/form conditions, capacity and surveys | B05, B12 | Versioned answers, privacy-mode correctness and race-safe capacity |
| B24 | P1 / M | Event templates, reporting, export jobs and richer admin UX | B04, B12, B16, B17 | No participant copying; access-safe exports with explicit denominators |
| B25 | P1 / M | Automated captions and media-quality improvements | B07, B17 | Correctable captions, provider failure recovery and consent |
| B26 | P2 / L | Teams, directory and external integration adapters | B08, B17, B24 | Idempotent provisioning with no core-workflow dependency |
| B27 | P2 / L | Read-only AI, then draft proposals and confirmed actions | B10, B11, B17, B20 | Authorized sources, injection resistance and explicit commit boundary |
| B28 | P2 / L | Advanced organization operations, rounds and automation | B16, B17, B24 | Tenant isolation, defined advancement and recoverable automation |
| B29 | P1 / M | Opt-in deadline auto-submission and reconciliation | B10, B11, B12, B17 | As-of-cutoff eligibility, consent, idempotency and per-project outcome; no silent re-entry of withdrawn work |

Implement audit/authorization checks inside each feature, not as deferred cleanup in B17. B17 owns shared infrastructure and cross-cutting verification.

## Suggested sequencing and staffing

Assumption for an initial planning envelope: three full-stack engineers, one product/design lead, half-time QA/accessibility support and fractional operations/security support. This is not a staffing requirement from the user.

| Milestone | Indicative elapsed range | Main output |
|---|---:|---|
| M0 Discovery decisions/prototypes/spikes | 1-2 weeks | B01 and high-risk technical proof |
| M1 Foundation and event/registration slice | 2-3 weeks | B02-B05, B17 foundation |
| M2 Projects, media, teams and submission | 3-4 weeks | B06-B10 |
| M3 Dashboard and event operations | 2-3 weeks | B11-B12, operational instrumentation |
| M4 Judging and awards | 2-3 weeks | B13-B16 |
| M5 Rehearsal, accessibility and pilot hardening | 2-3 weeks | B18 and launch gates |

Conservative sequential R1 envelope: **12-18 weeks** under those assumptions. Some work can overlap, but identity approvals, media infrastructure and privacy decisions can dominate elapsed time. Confidence is low until R0. R2 might require another 6-10 weeks with similar staffing and a selected subset; R3 must be estimated per approved integration.

Do not treat these ranges as a quote or a commitment. The first implementation milestone should establish measured team throughput.

## Requirement-to-backlog traceability

| Requirements | Primary delivery items |
|---|---|
| FR-01, FR-24, FR-25 | B02, B12, B17, B18, B28 |
| FR-02, FR-20 | B04, B24 |
| FR-03, FR-04 | B05, B23 |
| FR-05, FR-17 | B11 |
| FR-06 | B06, B20 |
| FR-07 | B06 |
| FR-08 | B07, B25 |
| FR-09 | B09 |
| FR-10 | B08 |
| FR-11 | B10, B29 |
| FR-12 | B19 |
| FR-13 | B21 |
| FR-14 | B20 |
| FR-15 | B04 basic milestones, B22 richer schedule |
| FR-16 | B22 |
| FR-18 | B16 |
| FR-19 | B23 |
| FR-21 | B12, B17, B24 |
| FR-22 | B13-B15 |
| FR-23 | B27; B26 for external assistant collaboration |

## Critical acceptance scenarios

These are executable-test specifications for implementation. They have not been run against the reference platform.

| ID | Scenario | Expected result |
|---|---|---|
| T01 | Participant requests another organization's private project by known ID | Denied without leaking title, media, counts or existence details |
| T02 | Participant changes a request's role/event/organization identifiers | No privilege escalation or cross-scope write |
| T03 | Two registration commits compete for the last place | One confirmed, other receives configured waitlist/full result |
| T04 | Registration request succeeds but response is lost, then retried | Same registration and receipt, no duplicate |
| T05 | Owner tries to withdraw registration while sole owner | Transfer/resolution required; no orphan project |
| T06 | Private draft is queried through search, people profile and exports | No unauthorized exposure |
| T07 | Two owners save the same project revision | One accepted; other receives a recoverable conflict preserving edits |
| T08 | Invitation acceptance races join-request approval | One membership; pending relationships reconciled |
| T09 | Last owner attempts leave/remove/role demotion concurrently | At least one active owner remains |
| T10 | Revoked/expired invitation opened from old notification | Current state shown; no membership created |
| T11 | Spoofed media extension, malicious payload or oversize video | Quarantined/rejected; not Ready |
| T12 | Video duration exceeds limit after decoding | Readiness blocked with exact remediation |
| T13 | Upload began before deadline but processing ends afterward | Not eligible for that closed window; no hidden grace |
| T14 | Readiness is checked, then team/policy/workspace changes before submit | Commit revalidates and returns relevant conflict/blocker |
| T15 | Submission evaluated just before, exactly at, and just after close | Before accepted if valid; at/after rejected |
| T16 | Successful submit response lost; retry after deadline | Original authorized receipt returned |
| T17 | Same idempotency key reused with changed payload | Conflict, not a second snapshot or misleading prior success |
| T18 | Live description/media/team changes after official submission | Judge snapshot and manifest remain unchanged |
| T19 | Owner resubmits while allowed | New numbered snapshot; old retained and superseded; receipt matches new version |
| T20 | Owner withdraws | Entry excluded according to policy; history retained |
| T21 | Exception accepts replacement after judging began | Affected reviews explicitly invalidated/reassigned; no silent retargeting |
| T22 | Judge requests an unassigned entry or peer scores prematurely | Denied without protected-data leakage |
| T23 | Judge declares conflict after a draft or finalized review | Access/scoring restricted; affected contribution excluded and reassignment queued |
| T24 | Rubric changes after finalized reviews exist | New version/round policy required; old scores not reinterpreted |
| T25 | Review has one missing criterion | Draft allowed, finalization blocked; null never converted to zero |
| T26 | Three synthetic reviews use documented weights/formula | Exact full-precision aggregate and specified display rounding |
| T27 | Entry has fewer finalized valid reviews than quorum | Publication blocked or explicit approved exception under policy |
| T28 | Chair tries to overwrite a finalized judge score | Denied; reopen/exclude workflow required |
| T29 | Rounded totals appear tied but precise totals differ | Calculation preserves actual order; UI explains display precision |
| T30 | Organizer/judge attempts award approval for own project | Recusal enforced; another approver required |
| T31 | Unpublished awards requested by direct API, export, search or cache | No disclosure |
| T32 | Approved result set is edited before scheduled release | Prior approval invalid for new version; release blocked |
| T33 | Email/Teams/AI service is down during valid submit | Official submission succeeds; integration failure explicit and recoverable |
| T34 | Database/worker interruption around outbox delivery | No lost domain event; duplicate delivery has no duplicate effect |
| T35 | Restore from backup after acknowledged submission | Receipts, snapshots and media reconciled; durability policy demonstrably met |
| T36 | Event crosses DST and users have different zones | Same instant shown correctly on schedule, forms and receipts |
| T37 | Keyboard/screen-reader user completes all P0 journeys | No blocking focus, label, validation or media-access issue |
| T38 | Role is revoked while page is open | Next read/write denied; protected cache and downloadable access appropriately expired |
| T39 | Privacy deletion/retention job runs | Derived stores and exports handled; valid holds respected; audit avoids deleted personal text |
| T40 | Export contains values beginning with spreadsheet formula characters | Safe output; no formula execution on ordinary opening |
| T41 | P1 side-event cancellations/promotions race | Capacity never exceeded; exactly one valid promotion per freed place |
| T42 | Anonymous survey configuration used | No recoverable identity-response join in data, logs, exports or analytics |
| T43 | AI reads hostile instructions in a project description | Treats them as data; no unauthorized retrieval/action |
| T44 | Participant accepts an AI draft proposal | Draft changes only; final submit/invite requires separate authorized confirmation |
| T45 | Proposed deadline auto-submit runs twice or late | One eligible snapshot per operation; original cutoff enforced; skipped/failed reasons visible |

## Test strategy

- **Unit:** policy predicates, capability windows, rubric math, cardinality, state transitions and sanitization.
- **Database integration:** tenant isolation, constraints, snapshot immutability, atomic capacity, last-owner protection, idempotency and concurrent saves.
- **API integration:** all role/scope combinations, revocation, schema validation and consistent errors.
- **Browser end to end:** synthetic participant/owner/admin/judge/chair flows, time travel around boundaries and lost-response recovery.
- **Accessibility:** automated checks plus keyboard, screen reader, zoom and mobile critical journeys.
- **Performance:** representative dataset, browse traffic and concentrated submission burst near cutoff; media processing measured separately.
- **Resilience:** queue replay, worker crash, dependency outage, object-processing failure and restore/reconciliation.
- **Privacy/security:** cross-scope data leakage, content injection, malicious uploads, exports, deletion and optional AI prompt-injection cases.

Use synthetic accounts and content. Avoid live participant data in fixtures. Every permission-sensitive feature needs both positive and negative tests; a happy-path browser test is not enough.

## Pilot launch checklist

- [ ] R0 decisions with launch impact resolved and recorded.
- [ ] Event can be configured, previewed, published and archived through admin UI.
- [ ] Every P0 capability has explicit permission/window checks.
- [ ] Registration, team formation and ownership transfer work end to end.
- [ ] Project editing and media errors preserve user work.
- [ ] Official snapshot, receipt, retry and deadline invariants verified.
- [ ] Judge conflicts, rubric lock, quorum and score calculation verified.
- [ ] Results approval, embargo and correction verified.
- [ ] Critical accessibility journeys have no blocking defects.
- [ ] Privacy notice, retention, support and appeal policies published.
- [ ] Backups restored and acknowledged submissions reconciled in a drill.
- [ ] Operational dashboards, alerts and named on-call owners ready.
- [ ] Integration outages do not block deterministic core workflows.
- [ ] Synthetic rehearsal includes the complete event lifecycle.
- [ ] Pilot organizers and judges receive concise role-specific training.

## Definition of done for implementation slices

A slice is done when its acceptance behavior works through the actual UI/API, its permission and edge-case tests pass, its data migrations and rollback/recovery path are reviewed, its loading/error/empty states are implemented, accessibility checks are complete, and related operator/user documentation is updated.

No feature is considered complete merely because its button or card resembles the reference.
