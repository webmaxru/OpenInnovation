# Architecture, integrations and quality

This document records the proposed architecture. For the architecture that shipped, see the [implementation review](implementation-review.md#architecture-and-release-gates).

## Recommended starting architecture

Use a **TypeScript modular monolith** with one web application and one background worker:

- React/Next.js for participant, admin and judge interfaces.
- Server-side application services sharing one authorization and validation layer.
- PostgreSQL for transactional data, JSONB for versioned form answers/manifests, and initial full-text/trigram search.
- Private object storage for original media and immutable processed versions.
- Durable job queue/outbox for media, email, exports, publication and integration jobs.
- Managed OIDC identity; one provider for the pilot.
- Accessible reusable components and a small original design system.

Choose supported versions during implementation and lock them. This is a recommended stack for delivery simplicity, not a user-mandated technology choice. Reconsider if the delivery team is materially stronger in another stack.

Do not introduce microservices, a separate search cluster, an event-streaming platform or a generalized rules engine for the first pilot. Stable module boundaries and an outbox leave room to extract services later.

```mermaid
flowchart TB
  U[Participant / Admin / Judge browser] --> W[Web application]
  W --> A[Authorization and domain services]
  A --> DB[(PostgreSQL)]
  A --> O[Private object storage]
  A --> ID[Managed OIDC identity]
  DB --> Q[Transactional outbox / durable queue]
  Q --> BG[Background worker]
  BG --> O
  BG --> M[Scan / transcode / caption services]
  BG --> N[Email provider]
  BG --> X[Optional Teams / calendar / AI adapters]
  A --> T[Redacted telemetry and audit]
  BG --> T
```

Deployment can be cloud-neutral. A Microsoft-oriented option is managed containers, managed PostgreSQL, Blob Storage, a durable queue, a secret vault, managed identity and application telemetry. Final service/region selection requires cost, identity, residency and operations decisions; no infrastructure is provisioned in this planning stage.

## Modules and interface ownership

| Module | Owns | Must not do |
|---|---|---|
| Identity/access | Sessions, role grants, organization/event scope | Trust client-supplied role or organization |
| Event/configuration | Policies, windows, forms, content, challenges | Rewrite published schema history |
| Participation | Registration, consent, capacity | Grant judge/admin privileges from registration mode |
| Workspaces | Projects, ideas, versions, teams, social activity | Mutate official snapshots |
| Media | Upload authorization, scan/processing, versioned objects | Declare unprocessed content eligible |
| Submission | Readiness, official snapshots, receipts | Depend on email success for commit |
| Judging | Entries, assignments, conflicts, reviews, aggregation | Read live workspace as judging evidence |
| Results | Award decisions, approvals, embargo, publication | Publish unapproved or stale result versions |
| Operations | Notifications, jobs, moderation, exports, audit | Bypass domain authorization through bulk tools |
| Assistant adapter | Authorized retrieval and proposed tool calls | Create an alternative permission or scoring system |

## API contract outline

These are proposed resource-oriented endpoints; exact framework routing can vary. Every resource is scoped server-side. Reads also require authorization.

| Operation | Suggested endpoint | Semantics |
|---|---|---|
| Event discovery | `GET /api/events` | Only visible events; cursor pagination |
| Registration draft/finalize | `PUT /api/events/{e}/registration-draft`, `POST /api/events/{e}/registrations` | Draft separate from commit; schema/policy version and idempotency key |
| Project discovery | `GET /api/events/{e}/projects` | Whitelisted facets, stable sort/cursor, visibility-safe counts |
| Project draft | `PATCH /api/projects/{p}/draft` | Expected version/ETag, validated patch |
| Publish workspace | `POST /api/projects/{p}/publish` | Explicit visibility transition |
| Media upload | `POST /api/projects/{p}/uploads` | Short-lived scoped upload authorization, quota and file policy |
| Complete upload | `POST /api/uploads/{u}/complete` | Verify object, enqueue scan/processing; not immediately ready |
| Team actions | `POST /api/projects/{p}/invitations`, `POST /api/projects/{p}/join-requests` | Deduplicate relationships; validate window and eligibility |
| Accept relationship | `POST /api/team-relationships/{r}/accept` | Transactional state/capacity/owner checks |
| Readiness | `GET /api/projects/{p}/readiness` | Workspace version, policy versions, blockers, warnings, allowed actions |
| Official submit | `POST /api/projects/{p}/submissions` | Expected version plus operation key; returns durable receipt |
| Withdraw | `POST /api/projects/{p}/submission-withdrawals` | Explicit reason/confirmation, no hard delete |
| Snapshot view | `GET /api/submission-snapshots/{s}` | Immutable authorized projection; judge identity redaction if configured |
| Judge queue | `GET /api/judging/assignments` | Current judge's assignments, scoped filters |
| Review draft | `PUT /api/review-assignments/{a}/draft` | Versioned scores/notes; incomplete allowed |
| Finalize review | `POST /api/review-assignments/{a}/finalize` | Completeness, conflict and version validation |
| Event configuration | `POST /api/admin/events/{e}/policy-versions` | Diff, impact preview, publish action and audit |
| Result approval/release | `POST /api/admin/result-sets/{r}/approvals`, `POST /api/admin/result-sets/{r}/publications` | Exact version/hash, approver capability, embargo |
| Export | `POST /api/admin/events/{e}/exports` | Authorized dataset, job ID, expiring download |
| Operation recovery | `GET /api/operations/{id}` | Actor-scoped status/receipt after uncertain response |

Standard error envelope:

```json
{
  "code": "SUBMISSION_WINDOW_CLOSED",
  "message": "The official submission window has closed.",
  "requestId": "opaque-correlation-id",
  "details": {
    "capability": "official_submission",
    "closesAt": "2030-06-15T16:00:00Z",
    "retryable": false
  }
}
```

The timestamp is a synthetic example. Validation errors include field keys and safe reason codes. Distinguish invalid input, unauthenticated, forbidden/unavailable, stale version, rate limit and service failure. Do not expose private record existence through different error detail.

Use CSRF protection for cookie-authenticated mutations, secure session cookies, request size limits and structured input validation. Idempotency and optimistic concurrency are required for business operations, not optional frontend conveniences.

## Search and filtering

Start with PostgreSQL indexes:

- Organization/event/status/visibility compound indexes.
- Project and person text-search indexes over authorized searchable fields.
- Join tables for challenge, skills, interests, team membership and personal activity.
- Stable pagination tie-break by immutable ID.

Do not index private drafts in a shared public search collection. If a separate search service is added later, index visibility metadata and apply authorization before retrieval and before result rendering. Revoke/delete derived documents promptly. Facet counts are scoped like results.

Store recent-view history only where useful and disclosed. Personalized matching can begin with shared skill/interest tags and a plain-language explanation, not an opaque employee score.

## Media pipeline

1. Server authorizes upload for a project, field and policy limit.
2. Client uploads to a private quarantine location with a short-lived URL.
3. Completion verifies object identity, byte size and actual file type.
4. Worker performs malware scan, metadata extraction and decode checks.
5. Images receive safe derivatives; videos receive playback derivatives, thumbnail and measured duration.
6. User-supplied transcript/captions are validated; automated captions are optional later.
7. Only a successful result becomes Ready.
8. Snapshot manifest binds immutable object versions and hashes.

Use CPU/memory/time limits for decoders and scanning. Do not process arbitrary remote URLs inside the trusted network. External links are references; embedded previews, if supported, use an allowlist and SSRF protections.

The UI shows upload versus processing separately and warns about deadline proximity. Autosubmit, if later enabled, cannot treat uploading/scanning as complete.

Original files and derivatives have retention/lifecycle rules. Deleting a live asset must not delete an object version held by an official snapshot or legal hold. Expiring signed URLs are generated on access, never stored as permanent snapshot evidence.

## Background jobs and failure handling

- Write domain state and an outbox event in the same database transaction.
- Workers claim work with leases and use retry policies with bounded exponential backoff.
- Assume at-least-once delivery; deduplicate using domain-event and operation keys.
- Track pending, running, succeeded, failed-retryable and failed-terminal states.
- A dead-letter/failed queue has an owner, alert and authorized replay action.
- Never convert a processing failure to Ready merely to unblock a participant.
- A scheduled publication job rechecks current approval/version/embargo at execution.
- Capacity promotions and invitation expiry use transactional current-state checks.
- Notification delivery failures do not roll back successful registration/submission.

Deadline jobs must be observable and restartable. Database timestamps, not worker local clocks, determine eligibility. If a scheduler is delayed, no project receives an undocumented extended deadline.

## Integration roadmap

| Integration | Phase | Contract and fallback |
|---|---|---|
| Managed OIDC | P0 | Stable subject mapping; identity outage blocks new authentication but does not corrupt existing work |
| Transactional email | P0 | Provider adapter, safe templates, delivery events; in-app receipt remains authoritative |
| Calendar files | P1 | Stable UID, timezone-aware times, event-change sequence; downloading never silently modifies a calendar |
| Teams workspace | P2 | Explicit organizer consent/scopes; one provisioning job per project; requested/provisioning/ready/failed states |
| GitHub/demo links | P0 links only | Validate HTTP(S) URL and visibility warning; no cloning or credential use |
| GitHub repository creation | P2, optional | Separate explicit authorization; do not make platform submission dependent on repository provisioning |
| Automated transcription | P1 | Provider/region approval, consent, quality correction and retry |
| Enterprise directory | P2 | Least-privilege fields, opt-in visibility, synchronization provenance |
| AI provider | P2 | Tenant data policy, authorized retrieval, cost limits, source citations and no essential dependency |
| Webhooks | P2 | Signed payloads, delivery IDs, retries, allowlisted destinations and secret rotation |

### Teams provisioning details

The source documentation describes automatic collaboration-space provisioning, but that behavior was not tested. OpenInnovation should initially show a user-provided external collaboration link. Native provisioning is later:

- Request clearly states space name, membership and service permissions.
- Owner/provider eligibility validated before queuing.
- Retrying cannot create duplicate teams/channels.
- Membership synchronization is policy-driven and auditable.
- Removing a member from the hackathon does not silently delete their work elsewhere.
- Provisioning failure does not block the core project or official submission.
- Secret grants and organization consent are managed by organization admins, not participants.

### AI safety and product boundary

The assistant is an adapter to the same application services:

1. Read-only Q&A with citations to authorized event content.
2. Discovery suggestions with disclosed filters.
3. Proposed text/form changes into a private draft.
4. Carefully scoped transactional actions with separate explicit confirmation.

Treat pages, uploaded files, comments and retrieved documents as untrusted data. Prompt injection must not change tool permissions. Tools receive scoped identifiers and recheck actor permissions and current versions. Never expose an unrestricted SQL, shell or arbitrary URL-fetch tool.

Show action preview, target, consequences and current draft diff. Accepting generated text is not consent to submit or invite. Do not give the model unilateral judging, eligibility, disqualification or publication authority. Provide model/provider transparency and opt-out under organization policy.

## Security and privacy controls

| Area | Required controls |
|---|---|
| Tenant isolation | Server-derived scope, central authorization, cross-tenant negative tests, scoped storage keys and exports |
| Identity | Managed provider, secure sessions, revocation, short privileged sessions, MFA via provider where appropriate |
| Content | Sanitized rich text, output encoding, CSP, safe URL handling, comment moderation |
| Files | Private-by-default objects, malware scan, decoded-type validation, signed access, quotas and immutable versions |
| Secrets | Secret manager references, managed identities where possible, rotation and no credentials in logs |
| Admin power | Capability separation, reasoned overrides, conflict checks, approval gates, audit |
| Data minimization | Only needed fields, explicit visibility, no copied corporate directory by default |
| Exports | Dataset-specific permission, expiring links, spreadsheet injection prevention, download audit |
| AI | Authorized retrieval, minimal context, provider data controls, action confirmation, injection evaluation |
| Abuse | Per-user/event rate limits, upload budgets, report workflow and invitation spam prevention |
| Dependencies | Locked versions, automated dependency/secret scanning, patch process and supply-chain review |

Suggested retention starting points for policy review: unsubmitted abandoned drafts 90 days after event archive; ordinary event workspace data 12 months; official submissions/reviews 24 months; security/audit events 12 months; export files 24 hours; notification previews 90 days. These are **planning defaults, not legal requirements**. Choose actual periods before launch and document backup expiry, legal holds and deletion rights.

Anonymous surveys need a separate design: eligibility token issuance and response storage must not retain an identity join key in the response path or analytics. If that cannot be guaranteed, offer an identified/confidential mode and label it accurately.

## Proposed nonfunctional targets

Targets are design and test goals, not measured current performance. The pilot envelope is **1 organization, 2 simultaneous events, 2,000 registered participants/event, 500 projects/event, 100 judges/event and 200 concurrent active sessions**. Re-estimate before larger deployment.

| Dimension | Proposed target / requirement | How to verify |
|---|---|---|
| Availability | 99.9% monthly service SLO; heightened monitoring and change freeze near close | Synthetic checks and availability/error-budget reports |
| Ordinary API latency | p95 under 500 ms at pilot load, excluding uploads and third-party work | Representative load tests with scoped datasets |
| Official submit latency | p95 under 2 s when required media already Ready | Concurrent transactional submissions and deadline burst |
| Page usability | LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 for primary pages under agreed mobile test conditions | Lab and privacy-respecting real-user measurements |
| Accessibility | WCAG 2.2 AA target; critical journeys keyboard/screen-reader usable | Automated checks plus manual assistive-tech testing |
| Integrity | Zero duplicate active memberships, receipts or finalized review contributions | Race/idempotency tests and reconciliation |
| Recovery | Database RPO <= 15 minutes and RTO <= 4 hours for general service | Restore drill before pilot; special submission controls below |
| Browser support | Current and previous major Chrome/Edge/Firefox/Safari; responsive 360 px and up | Cross-browser critical journey matrix |
| Localization | English first; externalized strings, pluralization and locale-aware dates/numbers | Pseudolocalization and timezone tests |
| Observability | Correlation IDs across request, outbox and worker; actionable alerts | Fault injection and on-call rehearsal |
| Privacy | No protected text or secrets in telemetry; retention jobs observable | Log sampling, permission and deletion tests |

**Submission durability is stricter than the general recovery target.** An acknowledged official submission must not be lost. Design for synchronous durable database acceptance plus replicated snapshot/media storage and reconcile receipts during recovery. If the chosen hosting topology cannot guarantee zero acknowledged-write loss for relevant failure modes, state the residual risk before pilot and obtain an explicit operational policy; do not claim a 15-minute RPO meets the zero-loss requirement.

## Operations and rollout

- Separate development, staging and production with distinct identities, storage and secrets.
- Use synthetic fixtures only in tests and previews.
- CI runs type/lint/unit/integration/browser tests appropriate to changed modules, dependency and secret scans.
- Database migrations use reviewed expand/contract patterns and tested rollback/recovery.
- Release behind event/module flags; flags cannot bypass authorization or snapshot invariants.
- Freeze routine releases near submission deadlines and awards publication.
- Monitor upload failure, submission error, queue lag, authorization denial spikes, judge coverage and notification delivery.
- Runbooks cover identity outage, media failure, submission slowdown, delayed scheduler, compromised account, erroneous award release and restore.
- Run a complete synthetic event rehearsal, including deadline crossing and recovery, before a real pilot.

## Cost drivers

Primary drivers are database/compute baseline, video storage/transcoding/egress, email, backup retention and optional AI. Measure per event: active participants, uploaded bytes, video minutes, retained snapshots, outbound messages and AI tokens.

Set organization/event budgets and upload limits before launch. Avoid a speculative currency estimate until hosting region, concurrency, media volume and retention are chosen. Alert on usage and enforce safe hard limits without deleting official evidence.
