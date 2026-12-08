# Product scope and feature requirements

## Product definition

OpenInnovation helps an organization run a repeatable innovation program from event preparation to results. It must work equally well for a small internal hackathon and, later, a distributed program with many challenges and venues.

**Primary outcome:** an eligible participant can discover an event, join or create a team, complete an understandable submission checklist, submit a verifiable version, and understand the result. Organizers can operate the event without database edits; judges can evaluate the correct version without conflicts or accidental disclosure.

**Non-goals for the first release:** billing, sponsorship sales, prize payment, a full learning-management system, source-code hosting, video conferencing, native team chat, employee-performance evaluation, automatic winner selection, native mobile apps, and a generalized no-code workflow builder.

### Planning conventions

All requirements are **P**, even when their inspiration is O/D evidence.

- **P0 / Core:** required for the first operational pilot.
- **P1 / Parity:** richer participant experience after the pilot.
- **P2 / Advanced:** integrations, AI, complex administration or scale only when justified.
- Acceptance statements specify required OpenInnovation behavior, not verified reference behavior.

### Actors

| Actor | Goal and boundary |
|---|---|
| Visitor | View deliberately public event information; no participant directory by default. |
| Participant | Register, discover work, contribute, manage own profile and activity. |
| Project owner | Manage one project's content and team; submit its official version. Ownership is not event administration. |
| Advisor | Offer expertise and be discoverable; may also participate. Not automatically a judge. |
| Judge | Review assigned official submissions in assigned rounds and disclose conflicts. |
| Judging chair | Manage a judging scope, coverage, moderation and award recommendations. |
| Event administrator | Configure and operate an assigned event; publish approved results when authorized. |
| Organization administrator | Manage organization membership, identity settings, event administrators and organization policy. |
| Platform operator | Maintain the service with audited, time-limited support access; no routine entitlement to private submissions. |

## Feature catalog

### FR-01 Identity and access - P0

**Evidence:** E01, E18, E19. Authentication mechanics are unverified.

- Use managed OIDC authentication; never implement password storage in the application.
- Bind identity to provider issuer and subject, not a mutable email address.
- Support an organization boundary and event-scoped authorization from the start.
- Keep participation modes separate from privileged roles. Registering as an advisor cannot grant judging or administrative access.
- Explain sign-in, invitation-only, permission-denied and session-expired states without disclosing hidden records.
- First pilot uses one configured identity provider. Additional providers and enterprise guest policy are P1/P2.

**Acceptance:** a participant cannot retrieve another team's private draft or a judge's score through URLs, search, exports, attachments, or API calls; a revoked session loses privileged access without relying on hidden buttons.

### FR-02 Event discovery and information - P0

**Evidence:** E01-E03; a general marketplace is U.

- Provide a minimal organization event list and direct event landing URLs as an OpenInnovation proposal.
- Event landing page includes purpose, audience, schedule/deadlines, participation rules, challenge overview, contacts and registration state.
- Support public, organization-only and invitation-only event visibility.
- Render editable content blocks with headings, rich text, links and licensed imagery; sanitize content.
- Expose a clear event timezone plus viewer-local dates. Show phase and next available action.
- Archive events read-only without silently making previously private content public.

**Acceptance:** an unpublished event is not returned in participant search; a closed event explains why registration or submission is unavailable and directs the participant to allowed next steps.

### FR-03 Global profile and event participation - P0, advanced discovery P1

**Evidence:** E03, E16-E19, E26.

- Global profile: display identity, skills, interests and optional professional links.
- Event registration: participant/advisor modes, willingness to receive invitations, venue or online mode, event questions and consent records.
- Allow multiple participation modes and multiple project memberships unless the event explicitly limits them.
- Separate profile changes from registration updates; event closure must not unnecessarily freeze a person's global profile.
- Profile page collects registrations, submissions, pending requests/invitations, bookmarks and activity.
- Do not expose email, organizational location or external-profile links beyond declared visibility policy.

**Acceptance:** updating a global interest does not rewrite a historical submission snapshot or silently alter an event-specific answer; the profile describes who can see each optional field.

### FR-04 Registration - P0; approval/capacity/waitlist P1

**Evidence:** E20, E26; active flow D/U.

- Use a step-by-step flow: eligibility, participation, profile, event questions, review.
- P0 fields: short/long text, single/multi-select, checkbox acknowledgement and URL.
- P1: file/video questions, conditional visibility, approval, capacity and waitlist.
- Store question-schema versions and consent-policy versions with answers.
- Preserve a private registration draft; incomplete draft is not confirmed registration.
- Recheck availability, deadline, capacity and invitation eligibility on commit.
- Provide confirmation, correction and withdrawal flows with explicit consequences.
- If withdrawing would violate the last-owner invariant, require ownership transfer or event-admin resolution first.

**Acceptance:** concurrent registration for the last available place cannot overbook; a retry returns the same confirmation; closed registration explains the restriction before and during final submission.

### FR-05 Participant dashboard - P0; activity refinements P1

**Evidence:** E04.

- Prioritize next action, not vanity metrics: complete registration, respond to invitation, resolve readiness blocker, submit or review published results.
- Show owned/joined projects, live-workspace state, official-submission state and deadline.
- Provide pending-team actions and links to work, challenges and schedule.
- P1 activity tabs show reactions, bookmarks and comments with privacy-aware links.
- Empty states offer a permitted action; closed-phase empty states do not suggest creating unavailable work.

**Acceptance:** an edited-but-not-resubmitted project shows a warning that judges still receive the older snapshot; a past deadline is not presented as an upcoming action.

### FR-06 Search and discovery - P0 basics; P1 facets

**Evidence:** E05, E06, E11-E16.

- P0: text search, challenge filter, own/joined filter, stable pagination and deterministic sort.
- P1: personal history, interests/skills, recruiting status, team size, venue, award, media, person and configured custom-field facets.
- Card information includes title, short summary, optional cover, tags, team indicators and authorized actions.
- Reflect filters in the URL and preserve them when returning from a detail screen.
- Distinguish zero results, loading, failure and lack of permission.
- Define AND across facet groups, OR within a group, with explicit exceptions in UI.
- Treat recommendations as explainable suggestions, not eligibility or ranking authority.

**Acceptance:** changing a filter resets the pagination cursor; back navigation restores the search; counts and facets cannot reveal private records.

### FR-07 Project workspace and authoring - P0

**Evidence:** E07, E09, E27; editor internals U.

- P0 project fields: title, summary, description, primary challenge, optional secondary challenges, tags, cover image, demo media, repository/demo links and configured questions.
- Proposed initial limits: title 120 characters, summary 280, description 20,000; all versioned configuration rather than inferred reference limits.
- Separate private editing drafts from an intentionally published event-visible project page.
- Show save state, content version and last editor. Use optimistic concurrency, not silent last-write-wins.
- Owners edit; ordinary team members view unless explicitly promoted or granted a future editor capability.
- Preview the participant-visible page before publishing.
- Support soft deletion with typed-title confirmation and retention policy; do not erase official review evidence through ordinary deletion.

**Acceptance:** two owners editing the same version receive a recoverable conflict; a private draft never appears in search; editing an official project's live description cannot alter the judge's snapshot.

### FR-08 Media and deliverables - P0

**Evidence:** E07-E09, E30.

- Support cover/gallery images and uploaded demo video; later add document attachments and richer embeds.
- Show upload, scanning, processing, ready and failed states independently.
- Validate file size/type, actual decoded duration, processing status and required media count before submission.
- Proposed pilot defaults: image up to 10 MB, video up to 250 MB and 120 seconds; organizers can choose approved policy limits.
- Provide thumbnails, playback controls and an accessible transcript/caption path.
- P0 supports user-supplied captions/transcript; automated transcription is P1.
- Keep uploaded media private until authorized; snapshot media versions remain immutable and retained.
- Clearly mark external demo/repository links as mutable references, not preserved evidence.

**Acceptance:** spoofed file extensions and an over-duration video cannot pass readiness; a failed upload offers retry without losing form data; an expired media URL can be refreshed only by an authorized viewer.

### FR-09 Challenges and venues - P0

**Evidence:** E03, E12, E13, E23, E30.

- Configure primary challenge categories and optional secondary tracks; the number allowed is event policy.
- Suggested pilot template: exactly one primary challenge and at most five secondary tracks.
- Each challenge contains title, description, sponsors/contacts, requirements, resources, dates, eligibility and judging/award scope.
- An explicitly noncompetitive track may accept projects without entering a judging pool.
- Show linked-project discovery and a guided link/unlink flow from either challenge or project.
- Venues can be online or physical and may carry local schedules/awards. Do not equate venue membership with access to private projects.

**Acceptance:** invalid challenge cardinality is rejected on save/submit as appropriate; changes after submission require a replacement snapshot or an audited exception, not silent reassignment.

### FR-10 Team formation and ownership - P0

**Evidence:** E10, E16, E17, E28.

- Owners invite eligible registered people with role and optional message; people request to join an open project.
- Invitations and requests have explicit pending, accepted, declined, withdrawn and expired states.
- Owners approve requests; recipients accept invitations.
- Reject duplicate pending relationships and make acceptance idempotent.
- Support recruiting needs, role descriptions and skill tags in P1.
- Maintain at least one active owner. Transfer ownership before the last owner leaves.
- Project membership is independent per project. A person can join multiple projects when allowed.
- Participation closure or removal invalidates future team actions but preserves historical snapshot membership.

**Acceptance:** simultaneous invitation acceptance and request approval produce one membership; an owner cannot remove the last owner; a revoked invitation cannot be accepted from an old notification.

### FR-11 Readiness and official submissions - P0

**Evidence:** E08, E09, E27.

- Calculate readiness server-side from required fields, challenge eligibility, team eligibility and processed deliverables.
- Show each blocker with a direct route to repair it; distinguish warnings from blockers.
- Require an owner to review a preview and submit an immutable numbered snapshot.
- Provide receipt ID, official version, server timestamp and relevant deadline.
- Resubmission creates a new snapshot and supersedes the earlier official version while allowed.
- Withdrawal removes the project from the active judging pool without destroying its history.
- Freeze judging to a selected snapshot and rule version.
- P1 optional deadline auto-submit requires explicit organizer policy and participant disclosure; manual-only is the default.
- Support audited exceptional reopen/extension with visible consequences for existing judging.

**Acceptance:** a request received at or after the configured exclusive closing instant is rejected; retries cannot create duplicate snapshots; an in-flight upload is not eligible media; judges never fetch the live workspace as a substitute.

### FR-12 Ideas - P1

**Evidence:** E11, E27, E28.

- Separate lightweight idea workspace with title, summary, description, tags, image, collaborators and social activity.
- Ideas do not enter the official judging lifecycle.
- Offer an explicit "Start a project from this idea" action that creates a new project with attribution and a source link. This conversion is P, not observed.
- Do not transfer reactions, collaborator consent or submission state automatically.
- Default collaborator addition uses consent. Organization-approved direct-add may be an explicit advanced policy, reflecting the documented reference variant.

**Acceptance:** creating a project from an idea leaves the idea unchanged and creates no membership for another person without the configured consent policy.

### FR-13 Social engagement - P1

**Evidence:** E04-E07, E11, E21.

- Likes, private bookmarks, comments and mentions; distinguish social engagement from competitive votes.
- One active like/bookmark per user and item, idempotent toggles and rollback on failure.
- Comments include author, timestamp, edit indicator and moderation/report controls.
- Mentions only select people visible in the same scope; notify only users entitled to read the target.
- Never display deleted/restricted text inside notification previews or activity feeds.

**Acceptance:** a like does not affect judging score; private bookmarks do not appear in other people's profiles; a moderated comment is removed from every derived surface.

### FR-14 Participant and advisor discovery - P1

**Evidence:** E16, E17.

- Separate participant/advisor views over shared profiles and event registrations.
- Search by skills/interests and filter by availability, timezone, venue and approved directory fields.
- Participant card offers profile, visible work and invitation, with disabled-action explanations.
- Use external contact links where authorized; native chat and advisor booking are not initial parity requirements.
- Offer expertise and availability fields for advisors, without granting project-edit or judging privileges.

**Acceptance:** a participant who disables invitations is excluded from "open to invitations" results; private contact fields remain absent from search results and exports.

### FR-15 Schedule - P0 basic; P1 richer filtering/export

**Evidence:** E14.

- Unified agenda for registration/project/submission windows, milestones and side events.
- Filter by type, temporal state and venue; display source/event timezone and viewer-local time.
- P1 export individual or filtered agenda items as calendar files with stable identifiers.
- Event edits regenerate the relevant schedule entries rather than leaving duplicated deadlines.
- Accessibility and daylight-saving transitions are first-class requirements.

**Acceptance:** the submission cutoff shown on schedule, dashboard, editor and receipt resolves to the same instant.

### FR-16 Side events - P1

**Evidence:** E15; transactional behavior U.

- Workshops, talks, mentoring and social events with online/in-person/hybrid format.
- Detail includes description, hosts/speakers, location/join link, start/end, capacity, accessibility and support contact.
- Grid and timeline views; search, date/type/format/status and personal RSVP filters.
- RSVP, cancellation, waitlist and promotion are proposals; ensure atomic capacity and explicit confirmation.
- Meeting links obey event visibility and may be hidden until registration is confirmed.

**Acceptance:** two users cannot both take the last place; cancellation can promote exactly one eligible waitlisted participant; cancelled sessions remain clearly marked in existing calendar subscriptions/exports.

### FR-17 Notifications and communication - P0 transactions; P1 preferences

**Evidence:** E21, E28.

- In-app inbox with unread count, entity links, read controls and actionable invitation/request cards.
- Required transactional templates: registration confirmation, team relationship changes, official submission receipt, deadline change, judge assignment and results availability.
- Optional email delivery through a provider; never put sensitive project text in email by default.
- P1 preferences, digests and mute; mandatory security/service notices remain separately governed.
- Failed email must not undo a successful submission; show delivery state and retry asynchronously.

**Acceptance:** each domain event generates at most one logical notification per recipient/channel; stale actions display current state instead of applying an outdated choice.

### FR-18 Awards and results - P0

**Evidence:** E13, E23, E30; publishing UX P.

- Group results by event, challenge, secondary track or venue.
- Support ranked placements and special awards without forcing every award into a numerical leaderboard.
- Separate proposed, approved and published result sets; allow a scheduled embargo.
- Present winning-project cards with award labels and accessible descriptions.
- Export only authorized published fields. Detailed scores and judge comments stay private unless a policy explicitly releases them.
- Correction creates a new published version with an explanation and audit record.

**Acceptance:** guessing an awards URL or exporting data before publication reveals no winners; published results reference the approved immutable result version.

### FR-19 Feedback and surveys - P1

**Evidence:** E22, E24.

- Separate product feedback from event surveys.
- Product feedback: praise/problem/suggestion, text, optional attachment and explicit contact permission.
- Survey builder uses versioned questions and an explicit anonymous versus identified mode.
- Required questions and branching are validated server-side; discarded branches do not retain irrelevant hidden answers.
- Show progress, save state, submission confirmation and correction policy.
- Aggregate reporting applies minimum-group thresholds and restricted access for free text.

**Acceptance:** an identified survey is never described as anonymous; anonymous configuration must prevent identity linkage rather than merely hide names in the UI.

### FR-20 Content and event configuration - P0

**Evidence:** E01-E03, E09, E30; authoring P.

- Event setup covers identity, visibility, dates, phases, registration schema, project schema, challenges, policies, rubric and results visibility.
- Content pages, navigation grouping, announcement banners, contacts and resource links are configurable.
- Draft/preview/publish and field-level validation; scheduled changes must show their effective time.
- Publish a coherent configuration version. Changes affecting eligibility or deadlines require impact preview and participant notification.
- P1 reusable event templates, cloning and translations.

**Acceptance:** event cloning copies configuration and content only, never participants, submissions, scores, private files or active invitations.

### FR-21 Event operations and moderation - P0

**Evidence:** inferred from participant workflows; all screens P.

- Event health dashboard, registration administration, project/submission triage and audit history.
- Searchable queues for processing failures, readiness blockers, pending approvals, moderation reports and judge coverage.
- Controlled support actions: registration correction, reassignment, disqualification, exceptional reopen and publication correction.
- Require reason, preview, scoped authorization and audit for sensitive overrides.
- CSV import/export includes preview, row errors, job status and spreadsheet-formula protection.

**Acceptance:** admins can explain who changed a deadline, why and which participants were notified; failed bulk jobs report partial outcomes instead of claiming complete success.

### FR-22 Judging - P0

**Evidence:** E08, E23, E27, E30. Judge/chair UI is P.

- Challenge/round-scoped assignments, conflicts of interest, readiness and workload coverage.
- Versioned rubric with scales, weights and reviewer instructions.
- Judge workbench shows the official snapshot, evidence/media, criteria, draft scores and private feedback.
- Explicit finalize; controlled reopen; no peer scores before the event's calibration/reveal policy allows them.
- Chair dashboard for coverage, missing reviews, conflicts, score spread and moderation.
- Deterministic calculations, missing-data handling and ties; human approval of awards.

**Acceptance:** an unassigned judge cannot access the review; missing reviews never become zero scores; publishing awards requires the declared review-coverage and approval gates.

### FR-23 AI assistance - P2, optional

**Evidence:** E25-E29; successful execution U.

- Start with read-only event Q&A and discovery grounded in authorized content with sources.
- Later offer proposed edits to private drafts, readiness explanations and safe action previews.
- Clearly separate generated suggestions, accepted draft changes and committed application state.
- Recheck permissions and current record version for every tool action.
- Confirmation is mandatory for submission, invitations, membership changes and destructive operations.
- Never use assistant output as a score, eligibility decision or winner without an authorized human decision.
- Conventional UI remains complete if the assistant is unavailable.

**Acceptance:** a malicious project description cannot instruct the assistant to disclose another team's draft; accepting a generated proposal does not submit a project.

### FR-24 Privacy, audit and retention - P0

**Evidence:** visible privacy/visibility surfaces; enforcement P.

- Policy-controlled visibility per event and submission; tenant/event scope on every query and file access.
- Record role changes, snapshots, judging finalization, overrides and publication in an append-only audit trail.
- Data export/deletion workflows distinguish personal data, contractual retention and audit integrity.
- Configurable retention, backup expiry, legal hold and deletion reports; no indefinite retention by accident.
- Restricted logs, signed downloads, malware scanning, rate limits and moderation controls.

**Acceptance:** removing access revokes future search, media, export and AI access; privacy erasure is propagated to derived stores according to a documented retention policy.

### FR-25 Organization administration and operations - P0 foundation; P2 advanced

**Evidence:** P, not observed.

- First pilot may have one organization, but storage and authorization use organization identifiers throughout.
- Organization admin controls identity policy and event-admin appointments; delegated event roles do not become platform-wide roles.
- P2 integrations, custom domains, approved branding, usage reporting and multiple organizations.
- Separate deployment operations from content administration.

**Acceptance:** integration credentials are unavailable to event participants and routine event admins; a restore drill preserves organization isolation.

## Success measures

These are proposed measurements, not reference-platform statistics.

| Outcome | Measure | Pilot target |
|---|---|---|
| Registration usability | Eligible test users complete without assistance | At least 90% in moderated usability testing |
| Submission confidence | Users can identify which version judges receive | At least 90% of tested owners |
| Submission reliability | Acknowledged official snapshots lost or mutated | Zero |
| Fair review coverage | Eligible submissions meeting configured review quorum before publication | 100%, or a separately approved documented exception |
| Operational independence | Routine event setup and results publication require database edits | Zero |
| Accessibility | Critical journeys have blocking keyboard/screen-reader defects | Zero at release |

Instrumentation must avoid recording draft text, survey free text, credentials, or protected profile attributes.
