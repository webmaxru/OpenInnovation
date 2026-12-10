# Judge and chair experience

**All judging screens, scoring mechanics and operating procedures here are proposed.** Research confirmed that official snapshots and human challenge-scoped judging matter; it did not reveal the source judge console, its weights or its algorithms.

Related requirements: FR-11, FR-18, FR-21, FR-22, FR-24.

## Design principles

- Judge the selected official snapshot, never whatever happens to be live now.
- Make conflicts and missing evidence explicit.
- Keep incomplete reviews distinct from low scores.
- Keep judges independent until a deliberate moderation stage.
- Preserve revisions and reasons; do not silently rewrite scores.
- Use computation to summarize evidence, not to choose winners without human approval.

## Judge information architecture

```text
My judging
  Event and round selector
  Onboarding / conflict declaration / rubric guidance
  Assigned queue
  In progress
  Finalized reviews
  Questions and support

Chair workspace
  Coverage and assignments
  Conflicts
  Review quality and moderation
  Ranking / ties / shortlist
  Award recommendations
  Approval history
```

Only assigned events/rounds appear. Judges who are also participants have an explicit mode switch; entering judge mode does not expand their participant directory or project-edit rights.

## Screen inventory

| ID | Screen | Content/actions | Critical state |
|---|---|---|---|
| J-01 | Invitation/onboarding | Accept role, confidentiality, rubric instructions, availability and conflicts | Declined or not yet accepted judges receive no submissions |
| J-02 | Assignment queue | Round, challenge, due date, progress, conflict state, official version | Empty, unassigned, locked, reassigned, overdue |
| J-03 | Review workbench | Immutable evidence and rubric side by side | Loading media, missing evidence, save failure, stale assignment |
| J-04 | Conflict declaration | Relationship category and private explanation | Declaring conflict suspends access; no scoring allowed |
| J-05 | Finalize review | Completeness summary and confirmation | Missing criteria/rationale, policy change, already finalized |
| J-06 | Finalized review | Own submitted scores and revision history | Locked; request reopen, not direct overwrite |
| C-01 | Coverage dashboard | Required/assigned/finalized counts, conflicts, workload | Entries below quorum visibly block release |
| C-02 | Assignment planner | Judge skills/availability, exclusions, workload and scope | Cannot assign self/team/conflicted judge |
| C-03 | Moderation | Score spread, evidence concerns, reopen/exclude decisions | No silent score edits or punitive forced agreement |
| C-04 | Ranking and ties | Transparent totals, review counts, tie groups, rationale | Provisional until all gates pass |
| C-05 | Award recommendation | Selected projects, placements, category limits and rationale | Versioned approval; conflicts and multiple-award policy checked |

## Judge onboarding

The invitation names the event, role, scope, approximate workload and review deadline. Acceptance records confidentiality and policy versions. Judges disclose current project membership, collaboration, reporting/financial relationships or other relevant conflicts according to event policy.

Known conflicts are computed from event membership where possible, but automation cannot detect all relationships. Provide self-report and chair review. Store sensitive conflict details separately from participant-visible feedback.

Suggested P0 policy: judges may participate in another non-overlapping challenge only when explicit conflict checks and independent assignment remain possible. If staffing is too small to avoid conflict, recruit another judge or mark the category noncompetitive; do not waive self-judging.

## Assignment queue

Default ordering: due date, then untouched assignments, then stable identifier. Do not sort the initial queue by popularity or prior scores.

Each row shows project display title or blinded identifier, challenge/round, official snapshot number, review status, deadline and estimated review effort. It must not show peer scores, likes, sponsor influence or unapproved awards.

Quick filters: not started, in progress, finalized, conflict, unavailable. A progress indicator reports finalized reviews / current valid assignments, not drafts.

## Review workbench

```text
+-----------------------------------------------------------------------+
| Assignment / Round / Challenge       Official version 3    Due ...     |
| [Back to queue]        [Declare conflict]         Saved at ...         |
+----------------------------------------+------------------------------+
| Official submission                    | Rubric version 1             |
| Title / allowed identity fields        | Criterion A [1 2 3 4 5]      |
| Demo video and captions                | Anchors and evidence notes   |
| Narrative and structured answers       | Criterion B [1 2 3 4 5]      |
| Immutable uploaded evidence            | ...                          |
| External links marked as mutable       | Participant feedback         |
|                                        | Private chair note           |
+----------------------------------------+------------------------------+
| [Save draft] [Report evidence problem]                [Finalize review]|
+-----------------------------------------------------------------------+
```

The evidence panel indicates snapshot timestamp, rules version and any formal exception. Author identities can be hidden under a blinded-review policy, but the UI must warn organizers that videos, repository links and text may still identify teams.

The score panel shows criterion-specific anchors and required evidence/rationale. The judge can save a draft with missing scores. Finalize requires every required criterion and declared conflict status.

A network outage preserves local unsaved entries subject to policy; it must not label a review finalized. Sensitive offline drafts should be minimal, session-scoped and cleared on sign-out. P0 may disable durable offline storage and retain only current-tab memory.

## Proposed rubric template

This original template is a starting point for organizer review, not a transcription of the reference rubric.

| Criterion | Weight | Evaluation question |
|---|---:|---|
| Problem and beneficiary clarity | 20% | Is the need specific and supported, and is the intended beneficiary clear? |
| Expected usefulness | 25% | Is the proposed outcome valuable, and is the reasoning for that value credible? |
| Distinctiveness of approach | 20% | Does the work offer a meaningful improvement rather than only a familiar label? |
| Delivery evidence | 25% | Does the demonstration support the claims and show a functioning or otherwise credible result? |
| Responsible next steps | 10% | Are feasibility, limitations, accessibility and relevant risks understood? |

Score on a 1-5 integer scale:

- **1:** little supporting evidence or the criterion is substantially unmet.
- **2:** partial evidence with important gaps.
- **3:** adequate evidence meeting the stated baseline.
- **4:** strong evidence with limited gaps.
- **5:** exceptional evidence against the published criterion.

Each criterion needs more specific examples in the event rubric. A polished presentation alone cannot compensate for unsupported claims unless the published rubric explicitly weights presentation. "Not reviewed" is null, never 1 or 0.

## Scoring and aggregation

For criterion `c`, weight `w_c` is a fraction; all required weights sum to 1. For a judge's score `s_jc` in 1..5:

```text
normalized_jc = (s_jc - 1) / 4
review_total_j = 100 * sum(w_c * normalized_jc)
project_total = arithmetic_mean(review_total_j for valid finalized reviews)
```

Use fixed-precision decimal arithmetic and full internal precision. Round only displayed totals to two decimals. A finalized all-1 review legitimately produces 0; a missing review contributes nothing and blocks quorum rather than contributing 0.

Example with weights above and scores `[4, 3, 5, 4, 3]`:

```text
100 * (0.20*0.75 + 0.25*0.50 + 0.20*1.00 + 0.25*0.75 + 0.10*0.50)
= 71.25
```

If three eligible finalized reviews total 71.25, 80.00 and 68.75, the aggregate is 73.333... and the displayed value is 73.33.

Recommended pilot quorum is **three independent finalized reviews per entry**. An event may configure another minimum before assignments. The chair sees both count and dispersion; a leaderboard with one review and another with five must not hide that difference.

P0 does not normalize judge scores, trim outliers, impute missing criteria, or blend likes into scores. Any later normalization must be declared in advance, versioned and explainable.

## Review lifecycle and corrections

```mermaid
stateDiagram-v2
  [*] --> Assigned
  Assigned --> InProgress: Save draft
  Assigned --> Conflict: Declare conflict
  InProgress --> Conflict: Declare conflict
  InProgress --> Finalized: Validate and confirm
  Finalized --> Conflict: Conflict discovered and contribution excluded
  Finalized --> Reopened: Authorized reason
  Reopened --> InProgress: New revision
  Conflict --> Reassigned: Chair allocates another judge
  Assigned --> Cancelled: Assignment removed
  InProgress --> Cancelled: Snapshot or assignment replaced
```

Finalization stores rubric version, snapshot ID, reviewer ID and review revision. A reopened review preserves the original and records who authorized reopening. An invalidated or conflicted review remains in audit history but is excluded from current aggregation.

A judge cannot directly alter a finalized score. A chair cannot type a replacement score into the judge's review. The chair can request clarification/reopen, record a moderation note, or exclude a review under a stated policy with approval.

## Assignment and coverage policy

P0 supports manual assignment with validation and bulk preview. A simple P1 helper can recommend assignments using challenge expertise, workload and conflict exclusions; it cannot bypass chair approval.

Hard constraints:

- No self-review or review of a project whose snapshot contains the judge as a member.
- No confirmed declared conflict.
- Judge accepted the role and is active in the round.
- Snapshot is eligible and belongs to the assigned challenge/scope.
- One active assignment per judge/entry/round.

Soft constraints: balanced load, sufficient expertise, time availability and reviewer diversity where policy permits. Do not use protected personal characteristics without a legitimate, explicit policy.

Coverage view shows each entry's minimum, assigned, started, finalized and excluded counts. Escalations target overdue judges and affected chairs. Reassigning an unfinished review preserves its history and informs both judges; it does not duplicate its contribution.

## Moderation, ties and awards

The chair first checks coverage and procedural integrity, then evidence concerns and large score differences. A difference is a prompt for examination, not proof that a judge is wrong.

Proposed tie policy, published before judging:

1. Group entries whose full-precision aggregate is equal.
2. If the event predeclared a tie-break criterion, compare its mean normalized score.
3. If still tied, either permit a shared placement or commission the same additional independent review process for every tied entry.
4. If a qualitative panel decision is permitted instead, record its members, conflict checks, reasoning and approval; retain the numerical scores unchanged.

No hidden arrival-time, popularity or project-ID tie-break. Display rounding must not create artificial ties in calculation.

Award selection may also require category-specific eligibility, venue membership, maximum awards per project and disqualification rules. Check these against the official snapshot and effective policy. The chair recommends; an authorized non-conflicted approver approves an exact result version; a publisher releases that approved version.

## Feedback, questions and appeals

- Separate participant-facing feedback from private chair notes and conflict information.
- Permit constructive comments tied to evidence; sanitize and moderate before release.
- Decide before launch whether criteria scores, totals, rankings or only qualitative feedback are released.
- Questions about unavailable media go to a support queue. Do not permit a private conversation that gives one team an undisclosed chance to replace evidence.
- P0 appeals can use a documented organizer contact and auditable admin workflow. P1 adds a participant portal.
- Appeals concern procedure, eligibility or factual error under published policy; they are not an unlimited request to negotiate scores.
- Correcting an award after publication creates a new result version and public correction note with appropriately limited detail.

## Judging acceptance gates

- Every review displays a verifiable immutable snapshot identifier.
- Conflict prevents scoring and excludes previously finalized conflicted reviews from aggregation.
- All required scores and rationale are present before finalization.
- Concurrent saves cannot lose a judge's edits silently.
- A rubric change after review starts cannot reinterpret existing scores.
- Missing reviews block publication under the configured quorum.
- Display rounding does not change calculation order.
- Results remain embargoed through direct URLs, search, notifications, exports and caches.
- A judge/organizer participant cannot approve an award for their own project.
