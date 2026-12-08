# Decisions, assumptions and risks

The decisions below are recommendations for planning. They are not evidence of user approval, and they do not claim to describe the reference product's implementation.

## Confirmed task scope

- Product name and private repository: **OpenInnovation** under **webmaxru**.
- First stage: detailed feature and solution planning, not implementation.
- Research source: participant-accessible Innovation Studio pages through Computer Use.
- Admin and judge experiences must be inferred and clearly labelled.
- No migration of source participant/project data and no source branding/assets are included.

## Recommended defaults

| ID | Recommendation | Reason | Revisit when |
|---|---|---|---|
| D01 | One organization for the pilot, multi-event model and scoped tenancy from the start | Avoid early SaaS complexity without painting authorization into a corner | Multiple independent customer organizations are confirmed |
| D02 | Managed OIDC identity; one provider first | Safer than application-managed passwords; fits organizational events | Public/external participation requirements are defined |
| D03 | Modular monolith plus worker, PostgreSQL and private object storage | Few moving parts with strong transactional guarantees | Measured bottlenecks or independent team ownership justify extraction |
| D04 | Independent capability windows | Registration, editing, team formation and submission need not close together | Never replace with a single status unless product scope truly removes the differences |
| D05 | Explicit manual official submission by default | Clear consent and predictable receipt; reference auto-submit only inferred from a message | Organizers require a documented automatic policy |
| D06 | Immutable official snapshots separate from live projects | Essential for fair judging, reproducibility and audit | Treat as core invariant |
| D07 | Owners edit/submit; ordinary members view by default | Matches observed role explanation and keeps authority understandable | A separately defined editor role is needed |
| D08 | Consent-based idea collaboration | Prevent unexpected affiliation and permissions | Organization explicitly approves disclosed direct-add |
| D09 | Human judging, three-review pilot quorum, versioned 1-5 weighted rubric | Transparent and implementable; no evidence of exact source mechanics | Organizer approves another scale/quorum before review starts |
| D10 | Likes are engagement, never competitive votes | Prevent accidental popularity contests | A separately specified public-voting program is approved |
| D11 | Separate award recommendation, approval and publication | Prevent accidental embargo leaks and conflicted decisions | Small-event policy combines actors without removing gates |
| D12 | Complete deterministic UI before AI | Essential workflows survive provider failures and are easier to audit | AI is demonstrably useful after core acceptance gates |
| D13 | External collaboration link first; native Teams later | Integration permissions/provisioning are independent risks | Organization grants consent and support ownership |
| D14 | Original brand and accessible interaction patterns | Functional inspiration does not require copying assets or visual identity | Brand/design review |
| D15 | Private repository and no license selected yet | User requested private planning; publication is a separate choice | User explicitly chooses licensing/public release |

## Intentional differences from the observed/documented reference

| Area | Reference evidence | Proposed OpenInnovation treatment |
|---|---|---|
| Idea membership | Help describes owner direct-add | Invitation/consent default; explicit organization policy can enable direct-add |
| Deadline automation | Closed draft message mentions unmet requirements and no automatic submission | Manual-only pilot; automation is later, opt-in and observable |
| Event discovery | Root navigation led to profile; marketplace unverified | Minimal organization event list is a proposal, not claimed parity |
| Assistant | Visible shell loaded incompletely; documentation advertises capabilities | Optional later module; no claim that observed assistant actions worked |
| Team collaboration service | Documentation describes automatic provisioning; a ready link was visible | User-provided link first, separately authorized provisioning later |
| Project creation/editor | Closed event prevented testing | Proposed draft/publish UX with concurrency controls |
| Judge scoring and admin console | Not accessible | Entirely original operational design with explicit policy defaults |
| Public access and tenancy | Participant context did not establish general public/multi-tenant behavior | Private organization-first pilot; deliberately controlled public information |

## Decisions required before implementation milestones

These are an implementation decision register, not requests to interrupt this planning stage.

| ID | Decision | Recommended starting answer | Owner / latest point |
|---|---|---|---|
| Q01 | Internal organization event or public/external program? | Internal pilot with optional invited guests | Product owner, before identity design |
| Q02 | Which identity provider and guest rules? | Existing managed enterprise OIDC provider | Organization admin/security, before B02 |
| Q03 | Hosting cloud, region and data residency? | Managed regional services; select on compliance/cost/team capability | Technical owner/privacy, before deployment |
| Q04 | License and eventual repository visibility? | Keep private, defer license | Repository owner, before any public release |
| Q05 | Who may see drafts, published projects, directory fields and results? | Team-only drafts, event-visible projects, opt-in directory contacts | Product/privacy, before B04-B06 |
| Q06 | Exact challenge counts, team-size and multi-team rules? | One primary, up to five secondary; multiple teams allowed, configurable limit | Event owner, before B09 |
| Q07 | Required deliverables and media limits? | Cover plus optional/required demo by event; initial 250 MB/120 s video ceiling | Event owner/technical owner, before B07 |
| Q08 | Manual or automatic official submission? | Manual | Event owner, before B10 |
| Q09 | Late exceptions and upload-processing delays? | No hidden grace; narrow audited exception with rejudging impact | Event owner/chair, before B10 |
| Q10 | Rubric, quorum, tie rules and multiple awards? | Original template, quorum three, published tie process | Chair, before B13 |
| Q11 | Blinded reviews and released feedback? | Named teams in pilot; private scores, reviewed feedback released after results | Chair/privacy, before B13 |
| Q12 | Can judges/organizers also participate? | Only in non-conflicting scope; never own-project scoring/approval | Governance owner, before appointments |
| Q13 | Privacy retention, deletion and audit basis? | Review proposed defaults per jurisdiction | Privacy/legal owner, before real data |
| Q14 | Survey mode and free-text reporting? | Identified/confidential first; anonymous only with validated unlinkability | Privacy/event owner, before B23 |
| Q15 | Which integrations, consent and support model? | Email first, external links next, Teams/AI later | Organization admin, before B26/B27 |
| Q16 | Pilot load and submission durability policy? | Proposed envelope; zero loss of acknowledged official submissions | Technical/product owner, before launch |
| Q17 | Accessibility and language commitments? | WCAG 2.2 AA target, English first, localization-ready | Product owner, before design system |
| Q18 | Appeal scope, window and response SLA? | Procedural/factual appeals via contact initially | Event owner/chair, before rules publication |

## Risk register

| Risk | Likelihood / impact | Mitigation and verification |
|---|---|---|
| Closed-phase research misses essential active workflows | High / high | Label unknowns; validate with a test event before claiming parity |
| Inferred admin/judge model does not match organizer needs | Medium / high | Prototype with organizers and judges; confirm policies at R0 |
| Live edits accidentally alter judged content | Medium / critical | Immutable snapshots/assets; T18/T21 and storage constraints |
| Deadline race or unclear timezone causes unfair rejection | Medium / high | Authoritative transaction time, explicit exclusive boundary, T13-T16/T36 |
| Media processing misses deadline or fails silently | High / high | Separate states, early warning, queue monitoring, no success fallback |
| Role or tenant data leaks through search/export/media/AI | Medium / critical | Central authorization and negative tests across every derived surface |
| Conflict of interest or incomplete reviews affect awards | Medium / high | Appointment/assignment checks, quorum, separate approval and audit |
| Rubric changes invalidate comparability | Medium / high | Version lock, re-review policy, no silent normalization |
| Award embargo leaks through API/cache/notification | Medium / high | Exact-version publication projection and T31/T32 |
| AI creates hidden actions or repeats hostile instructions | Medium / high | Read-only first, scoped tools, separate confirmations, T43/T44 |
| Teams/provider consent delays core delivery | High / medium | Links first; adapter and failure isolation |
| Over-configurable forms become a workflow-engine project | High / medium | Limited field types/conditions, versioned declarative rules, defer arbitrary automation |
| Performance plan ignores deadline burst | Medium / high | Explicit burst scenario, operational freeze and load rehearsal |
| Backups satisfy nominal RPO but lose acknowledged submissions | Medium / critical | Stronger snapshot durability and receipt reconciliation; launch gate |
| Documentation accidentally contains source personal/confidential material | Low / high | Only original specifications; no screenshots/record exports or actual source IDs |
| Scope grows toward a full event-management/enterprise suite | High / high | Protect R1 boundaries; separate integrations and parity releases |

## Open research backlog

Obtain authorized, disposable test access before exercising mutations. Prioritize:

1. Active participant project editor and media validation.
2. Official submit/resubmit/withdraw and deadline behavior.
3. Organizer setup and submission exception operations.
4. Judge assignments, score entry and results release.
5. Registration approval/capacity and membership races.
6. Mobile/accessibility and assistant execution.

Do not scrape or copy production event content to compensate for missing role access. Build synthetic examples and validate the proposed behavior with intended users.

## Stage-one completion boundary

This planning stage is complete when the original specification is persisted in the requested private repository, the documents link coherently, and evidence/inference limits are explicit.

The initial technical foundation is implemented, but the operational pilot remains a separate stage: approve the launch-impact decisions, create prototypes/spikes, then build R1 in dependency order. The repository does not yet contain event workflows, configured identity, tested integrations, provisioned production infrastructure, or verified source-platform parity.
