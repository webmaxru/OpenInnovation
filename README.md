# OpenInnovation

OpenInnovation is a self-hosted web app for running small hackathons and innovation challenges, from registration through judging and awards. A team can keep editing its project after the deadline: judges review the numbered snapshot the team submitted, not the changing workspace.

## Guides by role

Start with the **[OpenInnovation Handbook](https://salnikov.no/OpenInnovation/)** or read [Getting started](docs/getting-started.md) here. The handbook includes a practice event, illustrated submission and judging guides, and help with access, deadlines and results.

| Guide | What you'll do |
| --- | --- |
| [Event organizer](docs/event-organizer.md) | Configure and publish the event, manage registration, and appoint judges. |
| [Participant](docs/participant.md) | Register, join or start a team, and get a receipt for your official submission. |
| [Judge](docs/judge.md) | Review an assigned snapshot, declare a conflict if needed, and finalize your scores. |
| [Chair](docs/chair.md) | Assign judges, resolve gaps in review coverage, and recommend awards. |
| [Publisher](docs/publisher.md) | Independently approve the chair's proposal and release the results after the embargo. |

## Try it locally

You need **Node.js 24 or newer** and npm. Install **FFmpeg and FFprobe** on your `PATH` for video uploads. The local demo uses SQLite and synthetic accounts; it needs no cloud subscription or identity provider.

1. From the repository root, run `npm ci`.
2. Copy [`.env.example`](.env.example) to `.env.local`. Generate a signing key with the command below and paste the output after `SESSION_SECRET=` in `.env.local`. Keep this file private.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

3. Run `npm run dev -- --hostname 127.0.0.1` and open [localhost:3000](http://localhost:3000).
4. Choose **Sign in**, then **Sam Builder** under **Local rehearsal accounts** to join the sample event, *Build for better*. To try event management, sign in as **Alex Organizer** in a separate browser profile.

Local event data and uploaded media persist under `.data/`. The rehearsal accounts and SQLite backend are disabled in production.

For a read-only tour as a participant, organizer, judge or publisher, [install the optional demo dataset](test-data/README.md). It adds five synthetic events and refreshes their dates daily.

## Hosting an event

The app uses Next.js, React and TypeScript. The [operator guide](docs/operations.md) covers Microsoft Entra sign-in, container deployment, Azure Blob Storage, the optional PostgreSQL backend and backup recovery.

The current storage model serializes writes and caps event-platform state at **16 MiB**, including on PostgreSQL. There is no rated participant capacity. Before inviting participants, rehearse your expected load and a restore, and publish your event's privacy notice, retention policy and support contact. Uploaded media is re-encoded, not malware-scanned.

## Roadmap

These are proposed improvements, not features available today:

- **Larger events:** Split the single state record into relational tables so unrelated event operations can proceed independently.
- **Media and notifications:** Move media processing and scanning into background jobs; add delivery and retry handling for external notifications.
- **Competition formats:** Support multiple judging rounds and auditable corrections after results have been published.
- **Privacy and operations:** Give operators tools for retention and erasure, and alerts for storage pressure and failed jobs.

## Contributing

For a bug report, include the steps to reproduce it with synthetic data. For a change to registration, submissions or judging, include a test that exercises the affected role. Install Chromium with `npx playwright install chromium`, then run `npm run verify` for lint, type checks, unit tests, browser tests and the production build. PostgreSQL-specific checks are described in the [operator guide](docs/operations.md).

For the original requirements and their implementation status, see the [engineering design records](engineering/design/README.md) and [plan-to-implementation review](engineering/design/implementation-review.md). Keep product and operator instructions in `docs/`; keep engineering plans, decisions and reviews in `engineering/design/`.

The handbook builds directly from `docs/`, independently of the Next.js app. See [building and publishing the handbook](website/README.md) for preview commands and the GitHub Pages release process.

For interface changes, see the [design system](DESIGN.md). Run `npm run brand` to regenerate the logo, icons and social preview images. Run `npm run screenshots` to refresh the landing page's feature screens using the synthetic tour data; stop other `next dev` processes for this checkout first.

## License

OpenInnovation is licensed under the [MIT License](LICENSE). The bundled [Schibsted Grotesk](src/app/fonts/SchibstedGrotesk-OFL.txt) and [Spectral](src/app/fonts/Spectral-OFL.txt) fonts retain their respective SIL Open Font License notices.
