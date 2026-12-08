# Research evidence and coverage

## Method and limitations

- **Inspection date:** 2026-12-08.
- **Access:** an existing signed-in participant account, including ownership of existing projects.
- **Method:** desktop Computer Use, accessibility-tree inspection, and two visual checks where the tree did not provide the needed view.
- **Reference:** https://innovation-studio.microsoft.com/

The inspected event was already closed to project changes. Its awards and post-event survey were available. This made final-state behavior directly observable but prevented exercising creation, editing, registration updates, recruitment, and submission. A global profile editor could be opened and was cancelled without changes.

Coverage is by **page family and representative state**, not an exhaustive audit of every project, person, challenge, or help article. The walkthrough covered every main event navigation section exposed to the participant. It did not enumerate all content records or follow organization-only external resources.

No source code, network traffic, API responses, database schemas, browser storage, cookies, or administrative URLs were inspected. No hidden route was guessed to bypass a disabled control. No claim is made about the reference platform's backend architecture or permission enforcement.

The evidence below is deliberately abstracted. Route patterns use placeholders and are navigation locators, not runnable links to copied internal records.

## Evidence register

| ID | Surface / locator | Evidence and observed interaction | Limit |
|---|---|---|---|
| E01 | Event shell, `/events/{event}/...` | **O:** event identity, breadcrumb, registration status, phase-disabled creation menu, help, notification badge, account menu; grouped collapsible left navigation and assistant entry point. | Mobile layout and alternate roles not inspected. |
| E02 | Event information, `/events/{event}/page/{page}` | **O:** landing hero, event dates, organizer information, rich content, resource links, announcement banner, legal/help footer. Several informational pages opened. | Authoring and publishing controls unavailable. |
| E03 | Participation and additional-information pages | **D:** participant and advisor modes, profile skills/interests, invitation preferences, project versus idea distinction, primary and secondary challenges, multiple team participation, submission eligibility, human judging, and venue-specific variations. | Event prose can be stale or disagree with current UI; not proof of enforcement. |
| E04 | Dashboard, `/events/{event}/dashboard` | **O:** personal submission list, ownership/state badges, submitted and draft records, contextual deadlines, links to filtered project lists, activity tabs, and survey entry. Team-formation widgets were also exposed during loading. | No active invitation/approval scenario was executed; loading placeholders are not final data. |
| E05 | Projects, `/events/{event}/submissions/projects` | **O:** search, results count, sorting, pinnable filters, card grid, images, summaries, people, reactions, comments, bookmarks, join controls. Personal filters included own/joined, invitations, requests, reactions, recent views, skill and interest matches. | Search ranking, matching algorithm, pagination limits, and performance not measured. |
| E06 | Project filtering | **O:** award, challenge, team-size, keyword, event-question, media-presence, and project-member filters. Sort menu exposed ordering choices including recency and membership. | Exact Boolean combination and ranking semantics not tested. |
| E07 | Owned submitted project | **O:** project workspace, summary/tags, media gallery, video player controls, transcript entry, description, challenge links, custom answers, repository link, comments/likes tabs, team management tabs, recruiting and visibility areas. Editing/media/team controls were disabled. | No upload, video playback, transcript processing, editing, or comment posting executed. |
| E08 | Official submission status | **O:** a submitted project displayed a numbered official snapshot, submission timestamp, deadline in viewer-local time, and final-for-judging message. | Snapshot storage, version history access, and actual judge views unavailable. |
| E09 | Owned unsubmitted project after close | **O:** explicit not-submitted state; explanation said requirements were incomplete at the deadline and automatic submission had not occurred. Media creation and project editing were disabled. | This message suggests an automatic-submission capability, but its algorithm, settings, and successful execution are **U**. Do not treat it as verified automatic behavior. |
| E10 | Project team panel | **O:** owners versus members, owner edit entitlement, join availability, received requests, sent invitations, recruiting area, collaboration-workspace status and external link. | Acceptance, role transfer, last-owner protection, and provisioning not executed. |
| E11 | Ideas, list and representative detail | **O:** separate searchable/filterable collection, idea workspace, description, image/media area, owners, reactions, bookmarks, and comments. | No create/edit/conversion workflow executed. |
| E12 | Primary and secondary challenge lists | **O:** two challenge families, searchable cards, filters for linked projects/awards/personal relationships, sponsor-related controls, and disabled linking actions. | Cardinality enforcement and eligible-project picker unavailable. |
| E13 | Challenge details | **O:** modal detail, sponsor information, rich description/resources, linked-project count, view-projects action, challenge-link action, and award links. | No assumption that every challenge has identical fields or awards. |
| E14 | Schedule | **O:** dated agenda with milestones, side events and event dates; temporal filters; detail actions; per-entry and all-entry calendar export controls. | Calendar file format, recurrence, timezone/DST correctness, and updates not tested. |
| E15 | Side-event list and detail | **O:** search, grid/timeline modes, date/type/format/status/capacity-related filters, personal RSVP filter, modal details, hosts/speakers, meeting link, contact/support and calendar action. A waitlist filter appeared during loading but not in the settled visible filter set. | RSVP/waitlist behavior is **U**; do not infer availability from a transient placeholder. |
| E16 | Participant and advisor directories | **O:** separate directories; name/skill/interest search; availability, membership, timezone, skills, interests, location and custom-answer filters; profile cards and disabled invitations. | Advisor booking, private messaging, and capacity management were not observed as native workflows. |
| E17 | Participant information card | **O:** contact links, full-profile entry, skills/interests, project/idea tabs and invite action. | Personal details were not copied. Full third-party profile journey not exhaustively examined. |
| E18 | Global profile, `/profile` | **O:** registrations, submissions, pending, bookmarks and activity tabs; pending invitations versus outgoing requests; link back to earlier profile experience. Root navigation resolved to the profile for this account. | A general multi-event marketplace was **not** verified. Public landing and signed-out behavior unavailable without disrupting sign-in. |
| E19 | Profile editor | **O:** editable skills/interests and professional links, Save/Cancel controls. Opened and cancelled without edits. | Identity provisioning, avatar editing, profile validation and saving not exercised. |
| E20 | Registration status modal | **O:** already-registered state, unregister action, disabled update action. | No unregistration; new-registration form not opened in an active event. |
| E21 | Notifications drawer | **O:** unread badge, notification item, individual/all read actions and mute control. Drawer closed without using those actions. | Delivery channels, preferences, retention and action processing not tested. |
| E22 | Help/feedback drawer | **O:** positive feedback, problem report and suggestion entry points; policy links. | No feedback form submitted and no support ticket integration verified. |
| E23 | Awards, `/events/{event}/awards/projects` | **O:** hierarchical challenge/venue award categories, placement labels, winning-project cards and downloadable-results link. | Award selection, approval, embargo and publication mechanics are **U**. |
| E24 | Post-event survey | **O:** dedicated form, identification/privacy notice, required multi-select question, missing-answer message and disabled submit. Opened without answering. | Branching, later questions, anonymization implementation and submission behavior not tested. |
| E25 | Web assistant, `/events/{event}/ask` | **O:** conversation rail, Chat/Workspace tabs, layout controls, help, minimize and side-panel actions. Main content remained a loading skeleton during inspection. | No prompt sent; answer quality, tools and successful loading not verified. No deliberate new-conversation action. |
| E26 | Assistant guide, `/docs/izzy` and selected linked guides | **D:** conversational discovery, profile/registration assistance, proposals into private drafts, explicit save/submit, sources, team actions, and event-dependent permissions. Overview, profile/registration, project-lifecycle and collaboration articles read. | This is product documentation, not executed capability evidence. Other linked help sections were inventoried, not all read end to end. |
| E27 | Submission-lifecycle guide | **D:** readiness, official submit/resubmit/unsubmit confirmations; live edits do not update a snapshot; ideas have no judging-submit lifecycle; dates, ownership and settings govern actions. | Actual active-state dialogs inaccessible. |
| E28 | Collaboration guide | **D:** invitation/request acceptance, rejection and withdrawal; role/membership management; ownership continuity; idea owners can directly add registered collaborators under that product's policy. | Direct-add is not automatically adopted as an OpenInnovation default. |
| E29 | Assistant information page | **D:** team collaboration-space provisioning and an assistant available in that external space. **O:** corresponding ready/link state on an owned project. | The page described a web experience as forthcoming although the web shell was already visible. Treat narrative documentation as potentially stale. |
| E30 | Event rules and judging information | **D:** eligibility rules, required deliverables, duration/deadline limits, challenge-scoped judging, multiple rubric dimensions, separate local/topic awards and human winner selection. | Exact judge screens, weighting, scale, assignments, appeals and moderation are unknown. |

## Supported conclusions

1. The reference is an **event platform**, not just a project gallery. Content, registration, community, scheduling, submissions and awards share an event-scoped shell.
2. Projects and ideas share discovery/social patterns but have different completion semantics.
3. Team formation has two directions: owner invitations and participant join requests.
4. Official judging records are explicitly distinct from the editable project.
5. Dates and configuration affect both capability availability and explanatory UI.
6. Challenge and venue taxonomies matter beyond filtering: they also organize awards and judging.
7. Participant identity spans events, while registration, preferences and eligibility can be event-specific.
8. The assistant is an additional interface to workflows, not evidence that conventional forms can be removed.

## What cannot honestly be claimed

- That all displayed controls work or that authorization is correctly enforced.
- That the reference supports a public marketplace, arbitrary organizations, billing, public voting, anonymous judging, a native chat system, mentor booking, or the proposed technology stack.
- That a particular rubric scale, weighting method, tie rule, judge-assignment algorithm, grace period or retention period is used.
- That submission is always automatic, or always manual, at deadline.
- That visible data counts imply a measured concurrency, latency or availability requirement.
- That closed-event restrictions represent every event's configuration.
- That a disabled field or initial zero count is a real empty collection: several pages first rendered placeholders and subsequently populated.

## Next research, when authorized access exists

| Gap | Safe research session | Decision it resolves |
|---|---|---|
| Active registration | Test event and disposable identities, including external participant | Required fields, approval, invitation codes, capacities and withdrawal consequences |
| Project editor | Test project before deadline | Draft visibility, field schemas, upload limits, autosave and concurrent editing |
| Snapshot workflow | Submit, edit, resubmit, withdraw and cross deadline in a test event | Snapshot completeness, automatic-submit policy, audit and acknowledgement |
| Team formation | Two test participants and one owner | Invitation/request races, role transfer, last-owner protection |
| Organizer console | Read-only organizer walkthrough | Minimum viable admin configuration versus advanced features |
| Judge console | Synthetic assignments and rubric | Review workflow, score visibility, conflicts, moderation and exports |
| Accessibility/mobile | Keyboard, screen reader and narrow viewport walkthrough | Responsive layout, focus management, semantic labels and touch usability |
| Assistant execution | Synthetic records and non-sensitive prompts | Real grounding, consent, transaction safety, failure and cancellation behavior |

All implementation decisions below remain independent proposals. Evidence identifiers provide traceability, not permission to copy reference content or private data.
