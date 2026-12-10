# Participant experience

This is an original interaction design, not a pixel reproduction. Evidence E01-E24 informs the participant journey; field-level behavior and all wireframes below are **P**. Requirement identifiers refer to [the feature catalog](01-product-requirements.md).

## Information architecture

Proposed URL structure keeps organization and event context explicit:

```text
/organizations/{organization}/events
/events/{event}/about
/events/{event}/dashboard
/events/{event}/register
/events/{event}/projects
/events/{event}/projects/{project}
/events/{event}/projects/{project}/edit
/events/{event}/projects/{project}/submission
/events/{event}/ideas
/events/{event}/ideas/{idea}
/events/{event}/challenges
/events/{event}/challenges/{challenge}
/events/{event}/people
/events/{event}/advisors
/events/{event}/schedule
/events/{event}/sessions/{session}
/events/{event}/awards
/events/{event}/surveys/{survey}
/profile
/notifications
```

These are proposed OpenInnovation routes, not asserted reference routes.

The desktop shell has a top bar for event switching, registration status, create, notifications and profile. Left navigation groups:

- **My work:** dashboard, pending team actions, own projects.
- **Explore:** projects, ideas, challenges, participants, advisors.
- **Event:** overview, rules, schedule, side events, resources, awards.
- **Help:** support and, when enabled, assistant.

Hide modules the event has not enabled. Do not silently hide a previously available action when a phase closes: preserve context and show the reason where a user would expect to find it. Admin/judge workspaces appear only for authorized roles, with a clear mode switch rather than mixing privileged controls into participant cards.

At narrow widths, navigation becomes a drawer, filters become a sheet, cards become one column, and side panels follow the main content. Preserve critical status and submission actions without overlaying focused form controls.

## Screen inventory

| Screen | Purpose and primary action | Required content and states |
|---|---|---|
| P-01 Event list/landing | Choose event / register | Event visibility, purpose, dates, eligibility, phase, contact; no-access, unpublished, archived |
| P-02 Registration | Register / update | Step progress, participation modes, profile, questions, consent, review; draft, pending, waitlisted, confirmed, closed |
| P-03 Dashboard | Resolve next task | Own/joined work, official version, deadlines, invitations, reminders, results; first-use and post-event variants |
| P-04 Project discovery | Open / request to join | Query, result count, facets, sort, cards, recruiting indicator; skeleton, empty, failed, restricted |
| P-05 Project detail | Join / edit / view official version | Live title/media/description, challenges, custom fields, team, social activity, submission panel |
| P-06 Project editor | Save draft / publish workspace | Form sections, upload status, preview, saved state, version conflict and readiness links |
| P-07 Submission review | Submit / resubmit / withdraw | Official preview, blockers, warnings, changed-since-submit comparison, confirmation, receipt |
| P-08 Team management | Invite / approve / transfer | Members and owner roles, requests, invitations, recruiting toggle, capacity and permission reasons |
| P-09 Ideas | Discover / create / collaborate | Lightweight workspace and catalog; explicitly no official submission panel |
| P-10 Challenges | Find eligible work / link | Category, sponsor/contact, rules, resources, linked work, eligibility, results |
| P-11 People/advisors | Find collaborators | Skills/interests, availability, timezone, permitted contact links, profile and invitation |
| P-12 Schedule/session | Add to calendar / RSVP | Dates, timezones, milestones, format, capacity, speakers, accessibility and cancellation |
| P-13 Profile | Update profile / inspect participation | Global fields and visibility, registrations, submissions, pending, bookmarks, activity |
| P-14 Notifications | Read / act | Unread, category, event, timestamp, safe preview, current action state, preferences |
| P-15 Awards | View published results | Grouped categories/placements, winning projects, publication version and corrections |
| P-16 Help/survey | Send feedback / answer survey | Privacy statement, required fields, error summary, save/submit distinction, confirmation |
| P-17 Assistant (P2) | Ask / review proposal | Sources, permissions, conversation history, proposal diff and separate commit confirmation |

## Core journey 1: discover and register

```mermaid
flowchart LR
  A[Event landing] --> B[Check eligibility and dates]
  B --> C[Sign in]
  C --> D[Participation and profile]
  D --> E[Event questions and consent]
  E --> F[Review]
  F --> G{Server validation}
  G -->|Valid| H[Confirmed or pending approval]
  G -->|Recoverable issue| E
  G -->|Closed or full| I[Explain options]
  H --> J[Dashboard next steps]
```

### Registration form design

| Section | Fields / controls | Behavior |
|---|---|---|
| Eligibility | Rules summary, organization/invite policy, terms acknowledgement | Required acknowledgement tied to a version; show disqualifying conditions early |
| Participation | Participant/advisor modes, venue/online choice, availability | Multi-role allowed; capacity and inactive-option handling are explicit |
| Profile | Skills, interests, optional professional links | Indicate which edits affect the global profile; do not silently commit from an unrelated form |
| Event questions | Versioned schema with help and required markers | Conditional sections clearly announce changes; hidden answers excluded from final payload |
| Preferences | Team invitations, contact visibility, communication opt-ins | No preselected optional marketing consent |
| Review | Human-readable answers and privacy summary | Edit links return to the correct section; final button states the consequence |

On success, show a confirmation page, not just a transient toast. Pending approval and waitlist are not labelled "registered" without qualification. Save draft and final register are separate actions.

If capacity fills during completion, preserve answers and offer the configured waitlist or contact path. If an option is retired, existing registrations retain the historical answer; updating requires either permitted grandfathering or a clear replacement choice.

## Core journey 2: discover and join a team

1. Open project discovery and select a challenge, skill, or recruiting filter.
2. Read project purpose, requirements, existing team and visible recruiting needs.
3. Select Request to join. Preview the role, optional message, and what profile information the owner receives.
4. After submission, show Pending and a Withdraw action; do not show membership yet.
5. Owner receives a request with relevant event-registration and eligibility status.
6. Owner accepts or declines. Acceptance atomically checks current phase, capacity and membership.
7. Participant receives confirmation and the project appears under joined work.

The invitation direction uses the same relationship panel: owner selects an eligible person, chooses the proposed role and sends an invitation; the recipient decides. Neither an email link nor opening a notification accepts an invitation.

### Relationship state presentation

| Current state | Participant action | Owner action | Message |
|---|---|---|---|
| No relationship, recruiting open | Request to join | Invite | Explain role and capacity |
| Request pending | Withdraw | Accept / decline | Pending, sent date |
| Invitation pending | Accept / decline | Withdraw | Invitation role and sender |
| Already a member | Open team / leave if allowed | Manage role / remove | Current role |
| Expired or revoked | Start again if allowed | Re-invite if allowed | Explain why old action is unavailable |
| Team formation closed | View | View | Deadline/policy and support route |

Transfer ownership is a separate confirmation showing the new owner and the initiating user's resulting role. A last owner cannot leave a project orphaned.

## Core journey 3: author and submit a project

### Project workspace layout

```text
+-----------------------------------------------------------------------+
| Event > Projects > Project title              Bookmark  Share  Report  |
| Live workspace [Published]       Official submission [Version 2]       |
+--------------------------------------------+--------------------------+
| Title, summary, tags                       | Submission status        |
| Cover / demo / gallery                     | Version 2, timestamp     |
| Description                                | Live changes not included|
| Problem, proposed solution, evidence       | [Review changes]         |
| Challenge links and event questions        | Deadline with timezone   |
| Repository / demo links                    +--------------------------+
|                                            | Team / requests / invites|
| Comments and activity (when enabled)       | Owners, members, capacity|
+--------------------------------------------+--------------------------+
```

Use "Live workspace" and "Official submission" consistently. A single ambiguous "Submitted" badge is insufficient if the workspace has newer edits.

### Editor structure

- **Basics:** title, summary, tags and project visibility.
- **Story:** accessible rich text with plain-text-safe paste and a short writing guide.
- **Deliverables:** media upload cards, links and captions/transcript.
- **Challenge and eligibility:** selected tracks, specific requirements and team limits.
- **Event questions:** configured questions with conditional logic and retained schema version.
- **Preview and readiness:** participant view plus required repairs.

Section navigation shows incomplete required fields without blocking saving a private draft. Autosave applies only to a private editing draft, never to official submission. Show "Saving", "Saved at ...", "Unable to save", and a persistent retry action. Navigating away with unsaved edits requires a clear choice.

Suggested visible validation:

| Input | Error treatment |
|---|---|
| Missing title / over limit | Inline message and error summary link |
| Required media processing | State why submission is blocked; do not report the upload as ready |
| Disallowed URL scheme | Reject before preview; only approved HTTP(S) links |
| Invalid challenge combination | Explain maximum/required count and link to rules |
| Ineligible team member | Identify the issue to authorized owners without exposing private registration answers |
| Concurrent edit | Offer compare/reload and preserve local unsaved text |
| Deadline reached during form editing | Preserve draft and disable official commit with server-derived reason |

### Readiness and confirmation

The submission panel lists:

- Official status and selected snapshot, if any.
- Remaining blockers grouped by section.
- Warnings that do not block (for example an optional supporting link missing).
- Effective rules version and exact deadline, including event timezone.
- Whether live changes differ from the official version.
- Next permissible action.

Submitting opens an official-preview screen containing exactly the content to be frozen, not a second independently rendered live page. The final confirmation explains:

1. The selected official version will be evaluated.
2. Future live edits require resubmission while the window permits.
3. Team/challenge eligibility is checked again now.
4. External links can change and are not archived evidence.

On commit, navigate to a durable receipt page with receipt ID, official version and server timestamp. A notification/email is secondary.

```mermaid
sequenceDiagram
  actor Owner
  participant UI as Participant UI
  participant Service as Submission service
  participant Store as Database and immutable media
  Owner->>UI: Review submission
  UI->>Service: Read readiness for workspace version N
  Service-->>UI: Blockers, warnings, policy version
  Owner->>UI: Confirm official submission
  UI->>Service: Submit version N with idempotency key
  Service->>Store: Lock project and validate current policy
  Service->>Store: Save immutable snapshot and receipt atomically
  Store-->>Service: Committed official version
  Service-->>UI: Receipt and snapshot identifier
  UI-->>Owner: Durable confirmation
```

If the response is lost, the UI retrieves the operation by its idempotency key; it does not invent success or submit a different version.

### Submission panel state matrix

| Workspace / official state | Heading | Primary action |
|---|---|---|
| Private incomplete draft | Not ready | Complete required items |
| Ready, never submitted | Ready to submit | Review and submit |
| Submitted, unchanged | Official version N | View receipt |
| Submitted, live edits newer | Changes not in official version | Review and resubmit |
| Withdrawn, window open | Not entered in judging | Submit again |
| Closed, submitted | Final official version N | View official version |
| Closed, never submitted | Not entered in judging | View blockers / contact support |
| Exception granted | Limited submission window | Review scope and new deadline |
| Disqualified | Not eligible for this round | View permitted reason / appeal policy |

Auto-submission, if later enabled, needs an additional explicit policy panel: what is captured, the cutoff, required consent, and reasons a project may be skipped. Never imply success merely because a scheduled job ran.

## Supporting journeys

### Ideas

The idea workspace uses a shorter form and no judging panel. "Start a project" produces a new draft and asks which eligible collaborators to invite. The original idea remains with its author and history. Show that inherited text is editable and not automatically an official submission.

### Challenge discovery

The challenge page pairs a plain-language problem statement with required deliverables, eligibility, timing, contacts and related projects. A Link project dialog lists only projects the viewer may edit; each ineligible project explains the failed rule. A challenge result link appears only after publication.

### People and advisors

A profile drawer provides an overview and a full-page deep link. Contact information respects opt-in and organizational policy. Avoid exposing a full corporate directory merely because a user registered for one event. Sort results deterministically and explain skill matches.

### Schedule and side events

Agenda defaults to upcoming entries while an event is active and to all entries after it ends. Show event timezone and offer viewer-local display; never leave an unlabelled time. An RSVP opens a small confirmation with capacity, cancellation policy and optional accessibility requirements. External meeting links are visually distinct from internal actions.

### Profile and notifications

Global profile changes show their cross-event impact. Pending invitations/requests group by event, with status and effective deadline. Notification actions load current state before rendering a confirmation. Mute preferences do not remove a pending membership action from the dashboard.

### Results and feedback

Awards display published categories and winners without exposing unreleased scores. A participant may receive released feedback according to event policy. Survey pages state whether responses are identified or anonymous before the first answer and retain that explanation near Submit.

## Common interaction contract

| State | Required behavior |
|---|---|
| Loading | Skeleton matching the eventual layout; delayed-load explanation and retry; never show placeholder counts as confirmed facts |
| Empty | State why nothing is shown and one valid next action; distinguish no records from no matches |
| Validation failure | Error summary with focus, field-level errors and preserved valid input |
| Network failure | Persistent notice, retry and saved-state truth; no success-shaped fallback |
| Permission changed | Explain access loss, discard protected cached data, preserve only local content allowed by policy |
| Deadline changed | Refresh capability state, show old/new cutoff where relevant, notify affected participants |
| Destructive action | Named target, consequences and explicit confirmation; typed title for project deletion |
| Long-running job | Durable job ID, status and recovery path; user may leave the page |
| Deleted target | Safe unavailable message; no leaked title from cached search or notification |

All dialogs trap focus and restore it to the invoker. Keyboard access, 200% zoom, visible focus, screen-reader announcements and reduced motion are baseline requirements. Status must not rely on color alone. Error copy should name the problem and remedy, not expose internal stack traces.

## Design validation before implementation

Prototype registration, invite/request, project editing, official submission/resubmission, deadline closure and receipt recovery with synthetic content. Test at least participant, owner and advisor journeys. Observe whether users understand the workspace/snapshot distinction without an explanation from the facilitator.

Do not treat visual similarity to the reference as the success criterion. The criterion is predictable completion, safe permissions, clear state and an auditable official submission.
