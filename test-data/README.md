# Demo events

From the repository root, complete the [local setup](../docs/09-technical-foundation.md#local-rehearsal) first. These commands load the app's `.env*` configuration. They are optional; neither app startup nor migration installs the demo.

```sh
npm run demo:add
npm run demo:remove
```

Open **Explore events** after adding the data. `demo:add` installs or refreshes **five additional events** without replacing the local “Build for better” event. Every demo event title starts with **“Demo: ”**, carries a dashed _Demo_ badge and is listed after real events. Dates are anchored to midnight UTC on the install day, not to a fixed year. The running app **re-dates an installed demo on the first request of each UTC day**, so upcoming, open and completed stages stay current without rerunning the command.

| Stage on installation | Event                    | What to explore                                                                                                                 |
| --------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Upcoming              | Night Stop Design Sprint | Missed-connection card challenge; registration opens in 7 days                                                                  |
| Upcoming              | Seed Library Exchange    | Seed passport challenge; registration opens in 21 days                                                                          |
| Open: building        | Repair Bench Weekend     | Registration and building open; Bench Ticket has a two-person team and a published project page, but no official submission yet |
| Open: submitting      | Quiet Route Lab          | Registration and submission open; Folded Paths has an immutable submission receipt                                              |
| Completed             | Market Crate Relay       | Closed windows, archived event, reviewed submission and publicly released award for Crate Chorus                                |

Tasks are event **challenges**; teams are **project memberships**. Seven fictional accounts supply builders, a chair/organizer, a judge and an independent publisher. No passwords, Entra users, emails or media uploads are created.

## Guided tour

The package also carries the tour script, so the app shows **Take the tour** (header, landing page, sign-in page and `/tour`) only while the demo is installed. Anyone can choose a persona without an account:

| Persona    | Role                        | Tour stops                                                                 |
| ---------- | --------------------------- | -------------------------------------------------------------------------- |
| Mira Vale  | Participant                 | Workspace, live team project, judged submission, upcoming event            |
| Ari Wren   | Judge                       | Completed review, judging before assignments, published team pages         |
| Perry Moss | Organizer and judging chair | Event management, judging coverage, released results, next-event setup     |
| Jules Reed | Results publisher           | Independent approval, released results                                     |

Choosing a persona replaces any current session with a two-hour, read-only session as that fictional account. A tour bar shows the stops, notes and **Exit tour**. Persona accounts have no roles outside the demo, so they see real events exactly as an anonymous visitor does.

## The seal

The install manifest lists every demo record ID and a digest of their exact content. Every write path checks it: persona sessions cannot change anything, and real accounts, including admins, cannot register for, edit, archive or attach activity to demo records. Because nothing real can depend on the demo, refresh and removal never have to delete anyone's activity.

**Refresh and cleanup.** Both commands use a single application-store transaction. Refresh recreates the standalone demo, so event links and persona accounts stay stable but project and receipt IDs change. Removal deletes exactly the manifest's records, leaves unrelated records and the original local seed alone, hides every tour entry point and ends open tour sessions. If the digest no longer matches (for example after a manual edit of the store), both commands and the daily refresh stop without saving, and the app keeps serving the previous dates.

**Storage target.** The default target is SQLite (`DATA_FILE`, otherwise `.data/platform.sqlite`). For an intentionally chosen Blob or initialized PostgreSQL rehearsal store, configure the same storage environment and permissions as the app, then append `-- --target=blob` or `-- --target=postgres` to either command. A target mismatch fails before writing. Nothing is deployed or uploaded by default. Keep actual participants and rehearsal data in separate stores.
