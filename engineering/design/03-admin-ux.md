# Organizer and administrator experience

**Every screen in this document is proposed.** No administrator interface was available during research. The design is derived from the participant workflows that need configuration and operational support, not from claims about the source console.

Related requirements: FR-02, FR-04, FR-09, FR-18, FR-20-FR-25.

## Role separation

| Role | Scope | Typical duties |
|---|---|---|
| Organization admin | One organization | Identity policy, event creation, role appointments, retention and integrations |
| Event admin | Assigned events | Setup, content, registrations, projects, communications, exceptions and publication |
| Challenge manager | Assigned challenges | Challenge content and eligibility administration; judging access only if separately appointed |
| Judging chair | Assigned round/challenge | Rubric, assignments, coverage, moderation and recommendations |
| Results approver | Explicit event capability | Approve the exact result version for publication |
| Platform operator | Deployment operations | Reliability, incident response, audited break-glass support |

Roles may be combined in a small pilot, but the capability checks remain separate. A role holder who participates in the event must be recused from adjudicating their own project. UI "view as participant" previews effective presentation and permissions; it must not impersonate a person or submit actions in their name.

## Admin navigation

```text
Organization
  Events / Identity and access / Retention / Integrations / Audit
Event workspace
  Overview
  Setup
    Basics / Dates and capabilities / Registration / Project form
    Challenges and venues / Content and navigation / Policies
  Operations
    Registrations / Projects and submissions / People and teams
    Media jobs / Reports and moderation / Announcements
  Program
    Schedule / Side events / Surveys
  Judging
    Rounds and rubrics / Judges / Assignments / Coverage / Moderation
  Results
    Award definitions / Proposed results / Approval / Publication
  Reports
    Participation / Submission funnel / Judging coverage / Exports / Audit
```

## Screen specifications

| ID | Screen | Main content and actions | Critical safeguard |
|---|---|---|---|
| A-01 | Organization events | Draft/active/archived events, owner, dates; create/clone/archive | Cloning excludes people, work, scores and secrets |
| A-02 | Event setup wizard | Completion checklist and preview | Cannot publish an invalid configuration |
| A-03 | Capability calendar | Independent windows with timezone and dependency warnings | Server-side cutoff; impact preview on changes |
| A-04 | Form builder | Field list, validation, conditions, visibility and preview | Published schemas versioned; no silent answer reinterpretation |
| A-05 | Challenge/venue editor | Rules, contacts, deliverables, judging scope, capacity | Invalid references or unpublished tracks block publication |
| A-06 | Content manager | Pages, blocks, navigation, banners, schedule | Sanitization, preview and explicit publish |
| A-07 | Registration queue | Status, modes, eligibility, answers, approvals, exports | Least-privilege fields and atomic capacity |
| A-08 | Submission operations | Live/official state, readiness, challenges, flags, history | Overrides require reason and affect exact versions |
| A-09 | Team support | Owners/members, pending relationships, orphan risks | No anonymous owner impersonation |
| A-10 | Moderation queue | Report reason, target, context, prior actions | Quarantine versus deletion; appeal record |
| A-11 | Communication center | Audience query, message preview, schedule, delivery | Audience count preview, deduplication and cancellation |
| A-12 | Media/jobs console | Queued/failed/processing jobs, retries, correlation IDs | Retry is idempotent and cannot bypass readiness |
| A-13 | Judging administration | Rubrics, assignments and coverage | Conflict checks and version lock |
| A-14 | Results approval | Proposed placements, quorum, tie notes, approver | Approval bound to exact result version |
| A-15 | Publication | Preview, embargo, channels and public fields | No early disclosure through APIs, exports or caches |
| A-16 | Analytics/exports | Defined metrics, authorized datasets, export jobs | No hidden private content in analytics dimensions |
| A-17 | Audit/exception history | Actor, time, target, reason, before/after, request ID | Append-only; no ordinary delete/edit |
| A-18 | Retention/access settings | Policy, legal hold, role changes, integrations | High-risk settings require privileged confirmation |

## Event setup wizard

### Step 1: identity and audience

Choose organization, event name/slug, short description, contact, language, logo/cover, audience and visibility. Display the difference between:

- Public landing information.
- Event participation eligibility.
- Project visibility.
- Participant directory visibility.
- Results visibility.

These are separate choices. Public event information must not accidentally expose the participant directory.

### Step 2: dates and capabilities

Choose the event timezone from the list of IANA zones. It controls how deadlines are displayed to attendees, not how they are entered. In the event editor, enter opening and closing times in the browser's local timezone; they are stored as UTC instants. Configure windows for:

- Registration and registration editing.
- Project creation and live editing.
- Team invitations/requests.
- Official submission/resubmission/withdrawal.
- Each judging round.
- Feedback release and awards publication.

Timeline preview shows overlaps and gaps. Invalid ordering blocks saving; unusual but intentional ordering requires an explanation rather than automatic correction.

Example: live project editing may remain open after official submission closes. UI must explain that edits no longer affect judging. Do not implement all capability checks from a single "event closed" flag.

### Step 3: registration

Configure modes, eligibility, venue options, questions, acknowledgement versions and invitation preference defaults. P1 adds invite codes, approvals, capacity pools and waitlists.

Each field has:

| Property | Meaning |
|---|---|
| Stable key and display label | Key survives label changes; translations attach to label/help |
| Type and validation | Text/choice/acknowledgement/URL first; files later |
| Requiredness | Always required or conditionally required |
| Visibility | Participant-only, organizer-only, directory-visible with consent |
| Editability window | Whether participants may change it and until when |
| Eligibility use | Whether the answer can affect registration or submission |
| Retention category | Personal, operational, consent or public-profile data |

Preview as a new participant and as an existing registrant. Changing a published choice must not remove historical answers. Export includes stable keys and labels so downstream interpretation is possible.

### Step 4: project policy

Choose required fields, media constraints, challenge cardinality, team-size policy, allowed participant types, workspace visibility and manual/automatic submission policy.

The summary page must state the distinction between:

- Saving a draft.
- Publishing a live project.
- Submitting an official snapshot.
- Replacing or withdrawing that snapshot.

Manual submission is the recommended default. Enabling future deadline auto-submission requires a separate disclosure and operational failure policy.

### Step 5: challenges, program and content

Create primary categories, optional tracks and venues. Add challenge-specific deliverables and noncompetitive categories. Add landing/rules/resources pages and agenda entries. Preview navigation with disabled modules hidden.

The initial template includes plain-language eligibility, judging criteria, deadline, appeal/contact route, privacy notice and accessibility contact.

### Step 6: judging and awards

Create rounds, rubrics, judge pool, conflict policy, minimum review quorum, tie resolution, feedback release policy and award categories. Reuse a rubric only by version reference or explicit copy.

Require at least one authorized chair and results approver. A pilot may assign both to the same person only under the documented small-event policy; they still cannot approve their own project.

### Step 7: validation and publish

Publish checklist:

- Identity and visibility configured.
- Dates valid and timezone labelled.
- Registration and project schemas valid.
- Every competitive challenge has a judging/award path.
- Required deliverables have a usable upload path.
- Contacts and policy documents are present.
- Required roles appointed.
- Participant and judge previews pass.
- Notification templates configured.

The final action creates an EventPolicyVersion. Subsequent material changes show a diff, affected records, communications and migration/revalidation consequences.

## Operational dashboard

```text
+-----------------------------------------------------------------------+
| Event operations                  Phase: Submissions open   [Preview]  |
| Next boundary: official submission closes ...                          |
+---------------------+---------------------+---------------------------+
| Registrations       | Official submissions| Review coverage           |
| confirmed / pending | ready / missing     | complete / below quorum   |
+---------------------+---------------------+---------------------------+
| Attention queue                                                       |
| Media failures | orphan-risk teams | late exception requests          |
| Deadline changes awaiting notice | conflicts | publication blockers    |
+-----------------------------------------------------------------------+
| Recent high-impact actions with actor, reason and audit link           |
+-----------------------------------------------------------------------+
```

Counts must define their denominators. "Submitted projects" means projects with an active eligible official snapshot, not all project pages. "Review complete" means the configured quorum is met by finalized, non-conflicted, non-excluded reviews.

## Registration operations

Queue filters: status, participation modes, venue, eligibility issue, submission date and selected approved question fields.

- Open detail with answer/schema version and consent history.
- Approve/reject where configured; provide reason visible to the registrant.
- Move capacity only through a transaction, never by editing a displayed counter.
- Correct answers only with explicit provenance; preserve old values and actor.
- Withdrawing or suspending participation shows affected memberships and official submissions.
- Bulk actions preview target count and exclusions, require confirmation and return per-row results.

Do not let admins export arbitrary sensitive answers simply because they can see aggregate registration counts.

## Project and submission operations

The table has separate columns for workspace state, official state, eligibility, snapshot version, media readiness and review coverage.

An exception workflow is:

1. Select the affected project/event/challenge and specific capability.
2. Enter a reason and proposed effective interval.
3. Preview affected snapshots, assignments and notifications.
4. Obtain required independent approval for competitive-impact changes.
5. Apply an auditable exception, never mutate an existing snapshot.
6. Notify affected participants and chairs.
7. If a replacement snapshot is accepted after judging began, explicitly invalidate/reassign affected reviews.

Disqualification is separate from hiding a harmful public page. A moderation action may affect visibility without deciding competitive eligibility; conversely a disqualified project may remain visible if policy allows.

## Moderation and support

Reports contain target, category, narrative, reporter visibility and evidence. Queue states: new, triaged, investigating, actioned, appealed, closed.

Actions: dismiss report, request correction, hide from discovery, restrict comments, suspend participation, or refer for eligibility decision. Record reason and policy basis. Preserve evidence under retention policy and notify the affected person unless doing so would create a documented safety risk.

Support actions must use the admin's identity. Avoid "log in as this person" in the initial product. If support previews are later added, they are read-only and visibly watermarked.

## Communication center

Audience selection uses structured criteria such as confirmed participants, owners with incomplete deliverables, judges with pending reviews or venue attendees.

Before send, show audience size, sample personalization with synthetic/authorized data, suppressed recipients, channels, timezone and scheduled send time. Confirm a potentially large send. Deduplicate campaign and transactional messages; expose bounces and retryable failures.

Deadline changes must issue a transactional notice even when a participant has muted social notifications. The notice states the old and new deadline and the affected capability.

## Reporting definitions

| Metric | Definition |
|---|---|
| Confirmed registrations | Distinct active confirmed Registration records, excluding drafts/withdrawn/rejected/waitlisted |
| Active participants | Confirmed registrants with a declared meaningful event action in the period; document the action set |
| Project workspaces | Non-deleted projects, split by private draft/published state |
| Official entries | Projects with active eligible snapshots for the selected round |
| Submission conversion | Official entries divided by eligible published workspaces, with exclusions shown |
| Review coverage | Entries meeting required valid finalized-review count divided by eligible assigned entries |
| Completion time | Measured workflow duration, excluding explicitly paused sessions; aggregate only |
| Failure rate | Failed attempts divided by total attempts for a named operation and period |

Avoid a composite "innovation score" across people. Do not rank employees by participation, likes or judge scores.

Exports are generated asynchronously, access-scoped, time-limited, logged and protected against spreadsheet formula injection. Include schema version and generation timestamp. Never email an unrestricted attachment containing registration or judge data.
