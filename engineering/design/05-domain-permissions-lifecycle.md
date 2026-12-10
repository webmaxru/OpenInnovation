# Domain model, permissions and lifecycle

This is a proposed logical model, not a reconstruction of the reference database. IDs are opaque and immutable. Every organization-owned record carries an organization scope; event-owned records also carry an event scope.

## Aggregate boundaries

Keep these boundaries explicit even in a modular monolith:

1. Identity, organization membership and scoped roles.
2. Event configuration and published policy/schema versions.
3. Registration and consent.
4. Project/idea workspace, team and media.
5. Immutable official submissions and competition entries.
6. Judging assignments, reviews and aggregation.
7. Award recommendations, approvals and publication.
8. Communication, moderation, audit and background jobs.

## Logical entities

### Identity and event configuration

| Entity | Important fields | Invariants |
|---|---|---|
| User | ID, display name, status, profile reference | No authorization by display name or email |
| ExternalIdentity | user ID, issuer, subject | Unique `(issuer, subject)` |
| Organization | ID, name, slug, policy reference | Separate tenant boundary |
| OrganizationMembership | organization ID, user ID, status | Unique active relationship |
| RoleGrant | principal, capability/role, scope type/ID, expiry, grantor | Scope cannot expand through client input |
| Profile | user ID, skills, interests, permitted links, visibility | Public fields separated from restricted identity data |
| Event | organization ID, slug, title, timezone, publication state | Unique organization/slug; immutable identity |
| EventPolicyVersion | event ID, revision, capabilities, rules, effective time, author | Published versions immutable |
| CapabilityWindow | policy version, capability, open/close instants | `open < close`; exceptions separately recorded |
| EventPage | event ID, slug, draft blocks, published revision | Sanitized content; no executable HTML |
| FormSchemaVersion | event ID, purpose, revision, fields, conditions | Stable keys; published schema immutable |
| Challenge | event ID, kind, description, sponsor/contact, competitive flag | Primary/secondary taxonomy, not authorization role |
| ChallengePolicyVersion | challenge ID, eligibility/deliverable rules, effective version | Judged eligibility references exact version |
| Venue | event ID, kind, label, timezone, location/accessibility | Physical location optional for online venues |

### Participation and workspaces

| Entity | Important fields | Invariants |
|---|---|---|
| Registration | event/user IDs, modes, status, schema version, answers, option IDs | One current registration per event/user; history retained |
| ConsentRecord | user, event, policy ID/version, decision, timestamp | No inferred consent from page views |
| CapacityPool | event/option, limit, allocated count, version | Allocation transactional; count reconciliable |
| WaitlistEntry | pool, registration, sequence, status | One active place per pool/registration |
| Project | event ID, title, summary, live/published version pointers, visibility, state | Own team and official-submission pointer; no global shared team assumed |
| ProjectVersion | project ID, revision, content, form/policy version, editor, timestamp | Immutable revisions; optimistic current pointer |
| ProjectChallenge | project/version, challenge ID, relationship kind | Cardinality validated against policy |
| ProjectMembership | project ID, user ID, role, status, joined/left times | Unique active membership; at least one active owner |
| TeamRelationship | project ID, user ID, direction, role, message, state, expiry | One compatible active pending relationship; accept once |
| RecruitingNeed | project ID, role, skills, description, open state | Hidden/disabled when team formation unavailable |
| Idea | event ID, owner, content/version, visibility, state | No official-submission lifecycle |
| IdeaMembership | idea ID, user ID, role, consent/provenance | Invitation default; direct-add only under explicit policy |
| Asset | owner scope, upload state, policy, content type, size | Untrusted until scanning/processing succeeds |
| AssetVersion | asset ID, object key/version, content hash, decoded metadata, ready-at timestamp | Immutable bytes for submitted evidence |
| MediaJob | asset version, job kind, status, attempt, error code | Retry idempotently; outputs tied to input hash |

### Official submission, review and results

| Entity | Important fields | Invariants |
|---|---|---|
| SubmissionSnapshot | project ID, number, project revision, manifest, content, member/challenge copies, policy versions, submitter, timestamp, hash | Append-only; never points to mutable content as official evidence |
| SubmissionReceipt | snapshot ID, operation key, accepted timestamp, status | One logical receipt per accepted operation |
| OfficialSubmission | project ID, active snapshot ID, state, history revision | One active snapshot pointer per project |
| EligibilityDecision | snapshot/entry, rule version, status, reason, actor | Reassessment does not mutate snapshot |
| JudgingRound | event/challenge scope, rubric version, dates, quorum, state | Rubric locked when review starts |
| CompetitionEntry | round, scope, project, snapshot ID, eligibility state | One active entry per project/round/scope; snapshot pinned |
| RubricVersion | criteria, scales, weights, rationale requirements, revision | Required weights sum to 1; valid scales |
| JudgeAppointment | user, event/round/scope, status, acceptance | Appointment separate from registration mode |
| ConflictDeclaration | judge, project/scope, category, restricted reason, resolution | Confirmed conflict excludes assignment/review |
| ReviewAssignment | entry, judge, status, due date | Unique active `(entry, judge)`; conflict checks |
| ReviewRevision | assignment, rubric/snapshot IDs, scores, notes, state, revision | Finalization validates complete scores; prior revision retained |
| ModerationDecision | review/entry, action, reason, approvals | Cannot silently replace a judge's scores |
| AwardDefinition | event/scope, title, placement structure, eligibility | May be ranked or special recognition |
| ResultSetVersion | event/round, proposed placements, calculation inputs, state | Approval binds exact version/hash |
| ResultApproval | result version, approver, decision, timestamp | Conflict and separation policy enforced |
| AwardPublication | result version, visible fields, release time, status | Publication points only to an approved version |

### Community and operations

| Entity | Important fields | Invariants |
|---|---|---|
| Reaction / Bookmark | user, authorized target, type | Unique relationship; bookmarks private |
| Comment | target, author, text/revision, moderation state | Same scope as target; mention visibility checked |
| ScheduleItem | event, type, start/end, timezone, source reference | Generated deadline entries remain consistent with policy |
| SideEvent | event, hosts, format, venue, capacity, timing, access policy | Capacity shared with RSVP transaction |
| RSVP | session/user, status, waitlist position | One active attendance record |
| Survey / Response | schema version, privacy mode, answers, submission state | Anonymous mode uses unlinkable response design, not just hidden names |
| Notification | recipient, event, source event key, safe preview, read state | Delivery and read status separate |
| OutboxEvent | aggregate, revision, event type, payload, delivery state | Transactionally written with domain change |
| IntegrationConnection | organization, provider, credential reference, scopes | Secrets stored outside ordinary app tables |
| AuditEvent | actor, action, target, request ID, reason, redacted diff, timestamp | Append-only, access controlled, retention governed |
| ExceptionGrant | target/capability, interval, reason, approvals, affected versions | Narrow and time-bounded |
| ExportJob | requester, scope, dataset schema, state, file expiry | Authorization checked at execution and download |

### Core relationships

```mermaid
erDiagram
  ORGANIZATION ||--o{ EVENT : owns
  USER ||--o{ REGISTRATION : registers
  EVENT ||--o{ REGISTRATION : receives
  EVENT ||--o{ PROJECT : contains
  PROJECT ||--o{ PROJECT_MEMBERSHIP : has
  USER ||--o{ PROJECT_MEMBERSHIP : joins
  PROJECT ||--o{ PROJECT_VERSION : versions
  PROJECT ||--o{ SUBMISSION_SNAPSHOT : freezes
  PROJECT_VERSION ||--o{ SUBMISSION_SNAPSHOT : supplies
  SUBMISSION_SNAPSHOT ||--o{ COMPETITION_ENTRY : enters
  JUDGING_ROUND ||--o{ COMPETITION_ENTRY : includes
  COMPETITION_ENTRY ||--o{ REVIEW_ASSIGNMENT : receives
  USER ||--o{ REVIEW_ASSIGNMENT : judges
  REVIEW_ASSIGNMENT ||--o{ REVIEW_REVISION : records
  RESULT_SET_VERSION ||--o{ RESULT_APPROVAL : requires
  RESULT_SET_VERSION ||--o{ AWARD_PUBLICATION : publishes
```

## State machines

### Event publication versus capabilities

Event publication states: **Draft -> Published -> Archived**, with a controlled republish path for corrections. Operational phase labels such as registration, building, submission, judging and results are derived from capabilities and round state.

Capabilities remain independent. An archived event normally permits authorized reads and published results, not transactional participation. A "closed" label is not sufficient authorization logic.

For capability `k`, effective access is:

```text
allowed =
  authenticated_and_active_when_required
  AND organization_and_event_access
  AND capability_entitlement
  AND target_relationship_permission
  AND effective_window_open
  AND entity_state_allows_action
  AND no_applicable_denial_or_conflict
```

An exception may alter a named window or policy condition; it cannot bypass authentication, tenant isolation, ownership requirements or conflict-of-interest rules.

### Registration

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Confirmed: Valid commit and no approval required
  Draft --> PendingApproval: Valid commit requiring review
  Draft --> Waitlisted: Capacity full and waitlist accepted
  PendingApproval --> Confirmed: Approved with capacity
  PendingApproval --> Rejected: Decision with reason
  Waitlisted --> Confirmed: Promotion and confirmation policy satisfied
  Confirmed --> Withdrawn: Participant or authorized admin
  Confirmed --> Suspended: Policy action
  Suspended --> Confirmed: Authorized reinstatement
```

Reapplication or reinstatement retains prior decisions. Deleting a profile is not equivalent to withdrawing every event registration.

### Workspace and official submission

Workspace state and official state are independent:

```text
Workspace: private draft -> published -> archived / soft-deleted
Official: none -> submitted -> superseded by newer snapshot / withdrawn
Eligibility: pending -> eligible / ineligible / disqualified
Judging: not entered -> entered -> under review -> complete
```

Supersession is a relationship between immutable snapshots. A project may remain published while its official submission is withdrawn. It may have live edits after its official snapshot is locked.

### Team relationship

```text
Invitation: pending -> accepted | declined | withdrawn | expired
Join request: pending -> accepted | declined | withdrawn | expired
Membership: active -> left | removed | suspended
```

Acceptance checks event registration, active invitation/request, current role/capacity, effective window and absence of an existing membership. All happen in one transaction.

## Authorization matrix

The table gives default application permissions, not blanket access to all data. "Own" means the viewer's record; "assigned" means the specific event/project/round scope. Denials and conflicts override grants.

| Capability | Participant/member | Project owner | Judge | Chair | Event admin | Organization admin |
|---|---|---|---|---|---|---|
| View event-visible work | Within event policy | Within event policy | As participant or assigned snapshot | Assigned scope | Assigned event | By explicit event/support grant |
| Read private project draft | Own team | Own project | No | No | Audited support grant only | Audited support grant only |
| Edit live project | No by default | Own project | No | No | Explicit correction workflow, not impersonation | No by default |
| Invite/manage team | No by default | Own project | No | No | Audited team support | No by default |
| Submit/resubmit/withdraw | No | Own project and open window | No | No | Exception administration; not owner impersonation | No by default |
| Edit global profile | Own | Own | Own | Own | No routine editing | Restricted identity administration |
| View private registration answers | Own | Own, not teammates' private answers | No | Only fields required for eligibility | Assigned event and field capability | Policy/support grant |
| Configure event | No | No | No | Judging scope only | Assigned event | Create/appoint; event grant for operations |
| Configure rubric | No | No | No | Assigned round before lock | If separately granted judging capability | No by default |
| Read official judging evidence | Own team / visibility policy | Own project | Assigned entry | Assigned scope | Operational need and capability | No by default |
| Score entry | No | No | Assigned, non-conflicted | Only if separately assigned, non-conflicted | Only if separately assigned | No by default |
| View own review | No | No | Own assignment | Own if assigned | Own if assigned | No by default |
| View peer scores | No | No | Only after allowed reveal | Assigned scope | Separate judging-data capability | No by default |
| Reopen/exclude review | No | No | Request only | Reason and approval policy | Separate chair capability | No by default |
| Recommend awards | No | No | No | Non-conflicted scope | If separately granted | No by default |
| Approve/publish results | No | No | No by default | Explicit approver/publisher grant | Explicit non-conflicted grant | No by default |
| Export participant data | Own permitted data | Own team limited fields | No | Judging-scope dataset | Dataset-specific permission | Policy-specific permission |
| Manage organization identity | No | No | No | No | No | Own organization |

Platform operators have infrastructure duties, not ordinary content privileges. Support access is time-limited, purpose-bound, audited and disclosed according to policy. Technical operators may ultimately control infrastructure; operational controls and review must acknowledge that reality rather than promise impossible absolute separation.

## Immutable snapshot contract

An official snapshot freezes:

- Project text and structured answers.
- Referenced form and eligibility policy versions.
- Primary/secondary challenge selections.
- Team membership and roles at submission.
- Required deliverables and immutable asset-version IDs/content hashes.
- External URLs as strings, explicitly marked as mutable external references.
- Submitter, server timestamp, monotonically increasing project submission number and receipt.

The manifest includes a deterministic content hash for integrity checking. A hash is not a digital signature or proof that external material was truthful. Object versions must be retained for as long as their snapshots are retained; replacing a live gallery asset cannot overwrite the referenced bytes.

Review records reference a CompetitionEntry and exact snapshot ID. A late accepted replacement requires a new entry revision and a decision about invalidating/reassigning reviews; existing reviews never silently point at the replacement.

## Deadline and transaction semantics

- Store timestamps in UTC and the event's IANA timezone separately.
- Windows use **inclusive opening, exclusive closing**: `opensAt <= evaluatedAt < closesAt`.
- Evaluate the clock in the authoritative database transaction immediately before the snapshot is accepted. A request queued before close but evaluated after close is rejected with a clear message.
- Receipt timestamp is the authoritative acceptance time, not the browser clock or upload start time.
- A transaction validly accepted before the boundary may complete its response afterward.
- Retrieve an already successful idempotent operation before attempting a new deadline validation; retries after close return the original receipt, not a false failure.
- No hidden grace interval. Any grace/extension is an explicit capability exception.
- Uploads must be fully processed and ready at acceptance. Starting an upload before close does not reserve eligibility.

### Submit transaction

1. Authenticate and authorize; resolve a prior operation key if one exists.
2. Lock the project's official-submission/version boundary.
3. Compare submitted workspace revision and effective policy/schema versions.
4. Evaluate current window, owner status, team/challenge eligibility and media readiness.
5. Copy immutable content and manifest into the next snapshot.
6. Update the active official pointer; preserve supersession history.
7. Write receipt, audit event and notification/outbox event in the same transaction.
8. Commit; asynchronous delivery/processing follows without changing acceptance.

An idempotency key is bound to actor, operation, target and payload digest. Reusing the key with a different payload yields a conflict.

### Optional deadline auto-submission (P1)

This is a distinct, explicitly enabled system operation, not a way to bypass the manual submission window. The policy must state whether it enters previously unsubmitted work only or also replaces older official versions; default to the former. A withdrawn submission is not silently re-entered.

Capture only a project with an eligible owner, required consent, valid rules/answers and fully Ready media **as of the cutoff**. A delayed worker must use retained project, membership, policy and media-state history, never newer live content. The operation key binds event, project, cutoff and policy version. Record the system actor, consent provenance and whether the project was submitted, skipped or failed.

If sufficient as-of history is unavailable, fail visibly for operator review rather than fabricate an earlier acceptance timestamp. Record the cutoff/evidence time separately from the actual processing timestamp. Reconciliation lists every candidate and outcome, and notifies owners with receipts or precise non-submission reasons.

### Concurrency

- Use entity versions/ETags for edit, publish, team role and review changes.
- On conflict, return current version and a recoverable comparison path, not silent overwrite.
- Capacity allocation and last-owner checks require transactional locks/constraints.
- Judge assignment uniqueness is enforced in storage, not merely in UI.
- Configuration changes affecting eligibility cannot race a submission into an unspecified policy; the receipt records exactly which versions were used.

## Eligibility changes after submission

The snapshot records facts at acceptance. Later registration suspension, a discovered conflict, policy correction or disqualification produces a separate EligibilityDecision.

Default: do not retrospectively disqualify an accepted submission for an unrelated later profile edit. Competitive-impact changes require published policy, authorized decision, reason, notification and an appeal route. A team member leaving later does not rewrite who contributed to the official snapshot.

## Data deletion and retention

Ordinary project deletion hides the workspace and cancels open team relationships; it cannot erase an official snapshot or finalized review through a normal participant action. Withdrawal and privacy erasure are separate workflows.

If an official entry remains active, the deletion confirmation must say so and offer withdrawal as a separate permitted action. Deleting a live workspace cannot be presented as removing it from judging.

Before launch, choose retention periods by category and jurisdiction. The proposed baseline is in [the quality plan](06-architecture-and-quality.md); it is not legal advice. Privacy deletion may require anonymization or removal of retained evidence unless a valid retention basis/hold applies. Any redaction of an official record must preserve an audit trail describing that a redaction occurred, without retaining the deleted personal data inside the audit diff.
