# Engineering design records

These are the original planning records, not instructions for running the current product. Start with the [implementation review](implementation-review.md) to see which decisions shipped, where the design changed and which release gates remain open. For setup and hosting, use the [project README](../../README.md) and [operator guide](../../docs/operations.md).

| Record | Use it to find |
| --- | --- |
| [00 · Research evidence](00-research-evidence.md) | Participant observations, limits of the research and questions it left open (E01–E30) |
| [01 · Product requirements](01-product-requirements.md) | Feature scope, priority, acceptance criteria and proposed measures (FR-01–FR-25) |
| [02 · Participant experience](02-participant-ux.md) | Registration, team formation, authoring and submission journeys |
| [03 · Organizer and administrator experience](03-admin-ux.md) | Event configuration, operational queues, moderation and reporting |
| [04 · Judge and chair experience](04-judge-ux.md) | Trusted evidence, assignments, scoring, moderation and publication |
| [05 · Domain, permissions and lifecycle](05-domain-permissions-lifecycle.md) | Entities, state transitions, authorization, deadlines and snapshot invariants |
| [06 · Architecture and quality](06-architecture-and-quality.md) | Proposed stack, APIs, integrations, load envelope and recovery targets |
| [07 · Delivery and verification](07-delivery-and-verification.md) | Release boundaries R0–R3, backlog B01–B29 and acceptance scenarios T01–T45 |
| [08 · Decisions and risks](08-decisions-and-risks.md) | Defaults D01–D15, open questions Q01–Q18, risks and when to revisit them |
| [09 · Technical foundation](09-technical-foundation.md) | Historical design and operating assumptions for storage, hosting and migration |
| [10 · Implementation stages](10-implementation-stages.md) | What each delivery stage claimed and the limits it recorded |

The original numbering is retained so requirement, decision and test IDs can still be followed across files. The archive omits environment identifiers and private research locators. In the plans, **O** means observed, **D** documented, **P** proposed and **U** unverified; none of those labels is evidence that a feature shipped.
