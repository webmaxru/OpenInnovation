# Implementation stages and release boundaries

The original product documents remain the roadmap. This matrix describes the
implemented slice, not an assertion that all original R1/R2/R3 acceptance criteria
have passed.

| Stage | Implemented | Evidence |
|---|---|---|
| 1 - MVP lifecycle | Managed sign-in; scoped event roles; draft/publish/clone/archive; independent windows and question schemas; registrations, approvals, capacity, waitlists; private projects, separate published copies, team consent and ownership; readiness; numbered immutable submission receipts and evidence hashes | Domain, SQLite persistence and browser participant journey |
| 2 - Competition operations | Explicit judge assignments; self-review prevention; conflicts; draft/final reviews; weighted scores and quorum; moderation; human award proposals; independent evidence-bound approval; embargo and explicit publication | Domain invariants and multi-account browser results journey |
| 3 - Community | Attributed idea conversion; search; opt-in people/advisor directory; likes, private bookmarks and moderated comments; agenda; session capacity/RSVP waitlists; calendar download; identified surveys; in-app notifications, audit and CSV | Domain tests, exports and community browser journey |
| 4 - Hosted pilot | Private versioned Azure persistence; managed identity; Entra OIDC; secure cookies; sanitized images and transcoded video; CI, GHCR and Container Apps IaC | Release commands and deployment evidence in `.azure/deployment-plan.md` |
| 5A - PostgreSQL migration foundation | Opt-in PostgreSQL transaction adapter, checksum-verified one-time snapshot importer, bounded row-lock waits, verified TLS, explicit backend selection and fail-closed initialization. Preserves existing evidence serialization and receipts. | Dedicated PostgreSQL 17 CI job exercises migration CLI, contention, rollback, concurrent allocation/idempotency and the full browser suite. No live database provisioning or cutover. |
| 5B - Observability foundation (first slice) | Server-generated correlation IDs on API errors and readiness failures; structured logs contain only the ID, error type and optional component, never exception messages. | Focused tests and live revision `openinnovation-dev--0000003` verify response/log correlation, sanitized output and no ID on successful JSON responses. This is not retained monitoring or an alerting system. |
| 5B onward - Remaining enterprise platform | **Not implemented**: normalized relational persistence, durable job/outbox processing, external notification/calendar integrations, multiple judging rounds, post-publication result corrections, anonymous surveys, full privacy/erasure tooling, retained enterprise monitoring, actionable alerts and AI features | Requires a separately sized and approved operational release |

## Executable verification

- `npm test`: permission projection, deadlines, idempotency, stale writes,
  consent, last-owner protection, immutable submissions, conflicts, quorum,
  evidence-bound approval, social privacy, capacity, schema validation and exports.
- Persistence tests reopen SQLite, prove rollback and concurrent allocation.
  Blob adapter tests use the real Azure SDK over HTTP to exercise conditional
  creation, ETag collisions, retries and fail-closed storage errors.
- `npm run test:e2e`: independent browser contexts exercise participant/team,
  upload/submission, judge/chair/publisher, community, API denials, event setup,
  keyboard access and responsive layouts. Local identities are synthetic.
- `npm run typecheck`, `npm run lint`, `npm run build`: release checks.
- `npm run test:postgres` and `npm run test:e2e:postgres`: real PostgreSQL
  transaction/migration and browser verification. Require `TEST_POSTGRES_URL`
  pointing to a disposable loopback PostgreSQL instance; never production.
- Image publishing smoke-tests the Linux production container before pushing.
  Live cloud checks are distinct from local tests; do not report unperformed
  interactive Entra sign-in as passed.

## Pilot architecture limits

The single aggregate is deliberate: all domain mutations use one conditional
transaction, including registration capacity and results approval. This avoids
cross-replica in-memory state and preserves invariants at low idle cost, but
serializes writers. Every mutation copies the aggregate; there is a hard 16 MiB
serialized limit, bounded retry budget and no silent truncation. Audit,
notifications and idempotency receipts grow this aggregate.

The PostgreSQL bridge deliberately retains the single aggregate and 16 MiB
limit, replacing Blob CAS retries with a database row lock. It is an incremental
migration foundation, **not** a normalized schema or a throughput/scalability fix.
No production data has been moved. Existing Blob-backed deployments keep their
current backend unless an operator explicitly selects another one.

Use only for a small supervised event after a representative load rehearsal.
There is **no certified participant-count or peak-throughput guarantee**.
Monitor state size and write retries; migrate to transactional PostgreSQL before
larger events. Do not delete audit/receipts to conceal a capacity problem.
Versions are recoverable for 30 days, not immutable compliance/WORM records.
LRS does not protect against a regional disaster.

## Before collecting real participant data

An accountable operator must approve the privacy notice, purpose, retention,
support contact and consent wording; configure tenant access/MFA/guest policy;
verify each privileged role; complete role-revocation checks; rehearse backup restoration and
deadline-day operations; enable appropriate retained monitoring and budgets.
These governance decisions cannot be made by generated code.

On 2026-12-08, real Entra sign-in and bootstrap administrator access were
verified, followed by authenticated event-draft creation, durable reload and
archival. The synthetic event was never published and collected no participants.

Media is re-encoded/transcoded, never served as raw uploaded bytes. This is
**not malware scanning**. Uploads are capped at 25 MiB, images at 24 million
pixels, videos at 120 seconds. Add an isolated scanning/processing queue and
abuse controls before untrusted high-volume public intake. A failed metadata
commit can leave an inaccessible orphan; operators must reconcile aged media
against asset IDs before deletion, never delete submitted assets blindly.

Transcripts are user-provided. The generated VTT cue is a transcript fallback,
not accurately time-aligned captions. Event organizers must supply accessible
alternatives; the implementation does not claim WCAG certification.

Directory participation is opt-in. Survey responses are identified and the UI
explicitly says so. Notifications remain in-app; no mail or Teams message is
sent. Calendar exports are downloadable snapshots, not subscriptions.

An active event's rubric locks once judging begins. Published results are
read-only: there is no supported correction workflow yet. Suspend publication
when a correction is required rather than changing stored records manually.
