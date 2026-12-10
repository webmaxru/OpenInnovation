# Hackathon platform deployment

Status: Validated

## Unslop redesign release (2026-12-09)

- Requested scope: redesign public and signed-in interfaces, install Unslop,
  audit with Impeccable, regenerate social assets and redeploy.
- Retain the existing `openinnovation-dev` app in `rg-openinnovation-dev`,
  North Europe, subscription `d0b7d6ee-17bf-4c4f-b79d-4f6c2cb583fd`.
  Deploy only a verified GHCR image; no infrastructure, identity, secret,
  storage, scale or production-data changes.
- Local `npm run verify` passed: lint, typecheck, 49 unit/integration tests,
  seven Playwright journeys and production build. The final responsive audit
  passed 51 route/viewport combinations. Existing CSS specificity warnings remain.
- 2026-12-09 22:07 UTC: the Azure validation helper passed CLI/authentication,
  Bicep compilation, ARM validation and what-if using current non-secret settings
  and explicit non-deployable dummy secrets. The temporary parameter file was removed.
  The full template preview contains unrelated property changes and is **not**
  authorized for deployment; resource-level output contains no creates or deletes.
- Azure Policy returned no applicable assignments at the target scope.
  Static review confirms the unchanged identity has Blob Data Contributor
  scoped to only the platform and media containers. All Docker stages use
  `node:24-alpine`; the lockfile exists, and Linux image verification remains
  a release gate before any live image update.
- Baseline revision `openinnovation-dev--0000009` uses
  `ghcr.io/webmaxru/openinnovation@sha256:1bba2de8f68693d5168c1b918458baf78ab8d370293070f2c4fd1101ef843114`.
  Its published source is `b3342307f224e0e596334bdfba6c77f807967897`, which was
  not yet on `main`. That source is incorporated to preserve the deployed
  sealed demo, role tour, technical copy, MIT license and feature gallery.
  Backend, API, fixture and infrastructure code matches the current live source;
  no production feature is rolled back. The live baseline smoke script passes.
  The new gallery screenshots are generated from the redesigned real interface.

## Custom domain follow-up

Add the requested hostname to the existing `openinnovation-dev` Container App in
North Europe. Publish only its DNS-only CNAME and Azure ownership TXT in
Cloudflare; bind an Azure-managed certificate before switching the canonical
origin. Keep existing Entra web redirects and add the new callback. Parameterize
the binding for future infrastructure deployments. Do not redeploy the full
foundation, change the image, or rotate credentials for this cutover.

## Stage 5A follow-up plan (2026-12-08)

- MODIFY the existing Container App only by deploying a verified image.
- Keep subscription, North Europe resource group, managed identity, all secrets,
  Blob-backed state/media and resource sizes unchanged. No new Azure services.
- Include expired-login recovery and the opt-in PostgreSQL migration bridge.
  Leave PostgreSQL disabled: no database, connection secret or cutover.
- Validate the source locally and against real PostgreSQL in Linux CI, then
  smoke-test/publish an immutable image. Validate the existing target before
  any image update; verify live health, auth recovery and existing sessions after.
- Resource provisioning, database sizing/pricing and migration require a
  separate operator decision. A request for those constraints received no answer;
  no participant count, budget or permission to provision has been assumed.
- Local: 38 tests, five browser journeys, typecheck/build/lint pass. Runtime
  dependency audit reports zero advisories.
- PostgreSQL 17 CI job passed four migration/transaction tests and all five
  browser journeys: https://github.com/webmaxru/OpenInnovation/actions/runs/48158624830
  The SQLite job in that run found an ambiguous test selector (Next's route
  announcer also has role=alert); the selector now scopes to the app's main
  region and passed three repeated local runs. Final PR CI must pass.
- Operator explicitly requested deployment of stage 5A on 2026-12-08.
  Approval covers only the verified image update to the existing Container App;
  no new resources, settings, credentials or data migration.
- Follow-up CI and publishing run 48166550456 passed on the exact approved
  commit and produced image
  `ghcr.io/webmaxru/openinnovation@sha256:682b8725f058571292ccc9650e6b5dc5327dc29aa5d7c19ba0f39c5cb4d9884f`.
- Image-only deployment completed successfully to revision
  `openinnovation-dev--0000002`; the revision is active, receives 100% of
  traffic and has a ready, running replica. `/api/health` and `/api/ready`
  returned HTTP 200. The existing user-assigned identity, secret references,
  environment variable names, scaling policy and two container-scoped Blob
  Data Contributor assignments were verified after rollout.
- No Bicep provisioning, secret changes, storage cutover or production data
  migration occurred. Prior release evidence below remains historical.

## Intent

Extend the existing Next.js application and Azure Container Apps deployment.
Keep GHCR image publishing and the existing Azure region/resource boundary.
Do not introduce Azure Container Registry or store passwords in the application.

## Stages

1. MVP: authenticated event administration, registration, projects and teams,
   durable persistence, immutable submissions and participant dashboard.
2. Competition: assignments, conflicts, weighted reviews, quorum, explicit
   result approval/publication, notifications and audit.
3. Community: ideas, discovery, comments/bookmarks, agenda, RSVP/waitlists,
   surveys and operational reports.
4. Release: automated policy/API/browser verification, production build,
   deployment, restart/persistence and live smoke verification.

## All validation checks pass

   - [x] Redesign: core validation (CLI, auth, Bicep build, ARM validation,
     what-if); preview only, never apply the full infrastructure template.
   - [x] Redesign: Docker build and production image smoke test in Linux CI.
   - [x] Redesign: Azure Policy validation on the existing resource scope.
   - [x] Redesign: Node 24 runtime and static least-privilege role review.
   - [x] Redesign: local release checks, responsive browser audit, PostgreSQL CI.

   - [x] Domain cutover: compile both Bicep entry points, ARM validate/what-if,
     review existing role scopes, runtime, applicable policies and live baseline.
   - [x] Follow-up: Azure CLI/auth, Bicep compile, ARM validation and what-if
     for the explicitly approved existing-target image update.
   - [x] Follow-up: verify runtime Node.js 24 and unchanged least-privilege
     storage roles; no new Azure resource or infrastructure change.
   - [x] Follow-up: local release verification and PostgreSQL migration/browser
     CI on the exact deployment commit.
   - [x] Follow-up: recorded live deployment image and health/readiness checks.
   - [x] Core validation: CLI/auth, Bicep compilation, ARM validation, what-if.
   - [x] Azure Policy review: no inherited assignments returned for the target.
   - [x] Local build and application tests.
   - [x] Role review: user-assigned app identity has Blob Data Contributor only
     on platform/media containers, sufficient for SDK read/conditional write.
   - [x] Runtime: all Docker stages use Node 24 Alpine; CI uses Node 24;
     package engines require >=24. Container Apps runs the supplied Linux image.

## 7: Validation Proof

### Unslop redesign image-only release (2026-12-09)

Validation renewed: 2026-12-09 22:16 UTC; all checks passed.

- Source: `f8c8dbc270c5cafa0d3e05fde6faf0947c4aac15`, including deployed
  source `b3342307f224e0e596334bdfba6c77f807967897` as a merge parent.
- Local `npm run verify` passed: lint, typecheck, 49 unit/integration tests,
  seven browser journeys and production build. `npm run brand` and
  `npm run screenshots` completed. The integrated browser audit passed 51 views.
- Exact-source CI passed:
  https://github.com/webmaxru/OpenInnovation/actions/runs/48416891696.
- Exact-source image publication passed:
  https://github.com/webmaxru/OpenInnovation/actions/runs/48416916159.
  It repeats full verification, PostgreSQL transaction/migration and browser
  checks, builds the Linux amd64 Node 24 image and smoke-tests production auth,
  homepage and health behavior before pushing.
- Verified immutable image:
  `ghcr.io/webmaxru/openinnovation@sha256:2e09578b22040365dcbf4cbbe0abae25b660f76a9d29816af9a7caa425b0351e`.
- 2026-12-09 22:07 UTC: `validate-deployment.ps1 -Scope group
  -ResourceGroup rg-openinnovation-dev
  -Subscription d0b7d6ee-17bf-4c4f-b79d-4f6c2cb583fd` passed CLI/auth,
  Bicep build, ARM validation and what-if with a temporary non-deployable
  parameter file. That file was removed. The full template's unrelated
  property changes are not applied; this authorizes only the image update.
- `az policy assignment list` at the target resource with inherited scopes
  returned no assignments. Static review verified the two unchanged
  container-scoped Blob Data Contributor assignments and all Docker Node 24 stages.
- `az role assignment list --assignee 19503447-fa38-4783-b65c-1a34669bd57a
  --all` confirmed exactly those two Blob roles, on `platform` and `media`.
  No role or identity changes are required.
- `node scripts/verify-deployment.mjs https://openinnovation.salnikov.no`
  passed against the pre-release baseline after preserving its technical copy
  and existing smoke-test contract. Interactive Entra account sign-in remains
  a separate operator check.
- 2026-12-09 22:20 UTC: the image-only update completed. Revision
  `openinnovation-dev--0000010` is Healthy and Running, has one replica and
  receives 100% of traffic. Both latest and latest-ready point to that revision.
- The production verification script passes on the new revision. Twelve live
  brand/social assets match local source SHA-256 hashes byte-for-byte.
  Desktop/mobile theme, feature-tab interaction, and a read-only demo tour
  were exercised against the live origin with no page errors or overflow.
- Before/after comparison confirms unchanged identity, environment values,
  secret references, ingress/certificate, scaling and resource limits.
  Post-deployment RBAC still has exactly the two container-scoped Blob Data
  Contributor assignments. No production application records were written.
- Rollback reference:
  `ghcr.io/webmaxru/openinnovation@sha256:1bba2de8f68693d5168c1b918458baf78ab8d370293070f2c4fd1101ef843114`.
  PR https://github.com/webmaxru/OpenInnovation/pull/7 remains open for review.
  The deployed application source is `f8c8dbc`; subsequent evidence-only
  commits do not change the running image.

### Custom hostname

2026-12-08 23:00 UTC: both Bicep builds passed. `validate-deployment.ps1
-Scope group` passed ARM validation and what-if on the existing target with
dummy secrets. The full template preview includes unrelated changes and is
**not** applied. The existing Node 24 image passed `verify-deployment.mjs` on
the Azure hostname. No inherited policies were returned; the app identity
retains only the two container-scoped Blob roles. Public DNS returned the
direct CNAME and matching Azure ownership TXT before binding.

Azure issued the managed certificate and bound `openinnovation.salnikov.no`
with SNI. ARM what-if with `.azure/dev-domain.json` resolved the same host
and certificate ID as the live binding. Both Entra web callbacks remain
registered. Revision `openinnovation-dev--0000004` uses the same image digest
as `0000003`, is healthy and receives 100% of traffic. The live deployment
smoke test passed on the new origin, including durable readiness, same-origin
checks and the Entra redirect. Interactive sign-in was not repeated.

### Stage 5A image-only validation (2026-12-08)

- Commit: `10c8b2d9ce624b7411876621a9886901b5451b80`.
- GitHub CI: https://github.com/webmaxru/OpenInnovation/actions/runs/48159368312
  passed both jobs: 38 unit/integration tests, four PostgreSQL 17 migration/
  transaction tests, five E2E journeys on SQLite and PostgreSQL, lint,
  typecheck and production build. Local `npm run verify` passed on this head.
- Runtime: package requires Node >=24; all Docker stages use `node:24-alpine`.
  Application runtime dependency audit previously reported zero advisories;
  no runtime packages changed in stage 5A after that audit.
- Azure command:
  `validate-deployment.ps1 -Scope group -ResourceGroup rg-openinnovation-dev -Subscription d0b7d6ee-17bf-4c4f-b79d-4f6c2cb583fd`
  with an ephemeral parameter file containing current non-secret settings and
  explicit **non-deployable dummy** secret values: Azure CLI/auth, Bicep build,
  ARM validate and what-if all completed successfully. The ephemeral file was
  removed. No real secrets were read or substituted.
- The ARM what-if uses the existing full-infrastructure template, not the
  approved image-only update. It reported ten existing resources to deploy
  (Container App, environment, identity, storage, containers, role assignments,
  retention policy). These template changes exceed the approved scope and may
  reset protected configuration; **do not apply the full Bicep template**.
  Update only the Container App image on the existing revision/configuration.
- Static RBAC review: no infrastructure file changes; app Blob Data Contributor
  assignments remain scoped only to platform and media containers. Node 24
  build and runtime stages are unchanged.
- Live target read: `openinnovation-dev` provisioning state Succeeded, current
  image was the previously published digest before rollout; the image-only
  update deployed the verified Stage 5A digest to revision
  `openinnovation-dev--0000002` with 100% traffic. The new replica is ready
  and running; liveness and readiness endpoints return HTTP 200.
- Post-deployment verification: user-assigned managed identity remains
  attached; the existing environment variable names, secret references,
  min/max replica settings and platform/media container-scoped Blob roles
  remain unchanged. No infrastructure deployment, secret change, storage
  cutover or application-state migration occurred.
- This validation is for publishing/deploying the verified application image
  only. It is not approval to create/replace Azure resources, change secrets or
  switch production storage.

### Stage 5B error-correlation slice deployment (2026-12-08)

- Commit: `2d566d60207488e104b6f41368512262b0dd09ab`.
- Local `npm run verify`: 42 tests, five E2E journeys, typecheck, lint and
  production build passed. Existing CSS specificity warnings remain.
- GitHub CI: https://github.com/webmaxru/OpenInnovation/actions/runs/48169026799
  passed on the exact commit, including PostgreSQL and browser checks.
- Image publish/smoke test:
  https://github.com/webmaxru/OpenInnovation/actions/runs/48169512229
  passed and published
  `ghcr.io/webmaxru/openinnovation@sha256:5384112fbb39670f23a3e62143f68ef91fa33df31a0d0751827d547b284cad67`.
- Image-only update created healthy revision `openinnovation-dev--0000003`,
  with one ready/running replica and 100% traffic. The endpoint remains
  `https://openinnovation-dev.proudsky-1e27135f.northeurope.azurecontainerapps.io`.
- Live `/api/health` and `/api/ready` returned HTTP 200 without failure IDs.
  An unauthenticated same-origin `POST /api/platform` returned the expected
  HTTP 401 and the server-generated `X-Request-ID` exactly matched the response
  body's `requestId`. Unit tests also verify sanitized 500 logs.
- This remains an image-only release. No Bicep provisioning, secrets, identity,
  storage settings or production data were changed.

### Fjords redesign deployment (2026-12-08)

- PR: https://github.com/webmaxru/OpenInnovation/pull/4, squash-merged as
  `c13547c33b10e759edcc10e454249e0aebf2b6cc`.
- Scope: visual redesign (design system, logo, favicon/app icons, Open Graph
  and Twitter images, web manifest, bundled OFL fonts). No data model, API,
  auth, infrastructure or secret changes.
- Local: typecheck, 42 unit tests, production build and 5/5 Playwright
  journeys passed.
- GitHub CI on the PR head `45ecbd4`:
  https://github.com/webmaxru/OpenInnovation/actions/runs/48186983130
  passed (`verify` and `postgres`). The first push failed `npm run lint` on one
  Biome format error in `globals.css`, fixed in that commit.
- Image publish/smoke test:
  https://github.com/webmaxru/OpenInnovation/actions/runs/48187429598
  passed and published
  `ghcr.io/webmaxru/openinnovation@sha256:1cbd5cd21402a679437ce084e0b53b042774158cbd338629827a089a6993d21f`.
- Image-only `az containerapp update` created revision
  `openinnovation-dev--0000005`: Healthy, Running, one replica, 100% traffic.
- Live checks, all HTTP 200: `/api/health` (`{"status":"ok"}`), `/api/ready`
  (`{"status":"ready"}`), `/favicon.ico`, `/manifest.webmanifest`,
  `/opengraph-image.png`, `/twitter-image.png`, `/icon.svg`, `/apple-icon.png`.
  The homepage serves the new `theme-color` `#0a2230`, an absolute
  `og:image` on the live origin and `twitter:card=summary_large_image`.
  Desktop (1440px) and mobile (390px) renders showed no horizontal overflow
  and loaded the bundled Schibsted Grotesk and Spectral fonts.
- Rollback: `az containerapp update -n openinnovation-dev -g rg-openinnovation-dev --image ghcr.io/webmaxru/openinnovation@sha256:5384112fbb39670f23a3e62143f68ef91fa33df31a0d0751827d547b284cad67`
  (the image of revisions `--0000003` and `--0000004`).
- Manual follow-up: upload `public/brand/github-social-preview.png` under the
  repository's Settings > Social preview. GitHub offers no API for it.

   Local: 35 tests and 4 Playwright journeys pass, typecheck/build pass, lint
   has no errors (CSS ordering warnings remain). The build has no dynamic-file
   tracing warnings after production paths were explicitly isolated.

   Azure validation helper (`validate-deployment.ps1 -Scope group`, existing target):
   CLI/auth/build/ARM validation/what-if all PASS. Preflight used the existing image
   and explicitly non-deployable identity/secret placeholders. Actual credentials
   and release image must be revalidated before apply.

   What-if reviewed: eight new resources, two modified, no resource deletions.
   The helper's textual counts include nested property changes; the reported
   "Delete" markers are server-default/read-only properties, not deleted resources.
   No existing application data store exists to migrate or overwrite.
   Both Bicep entry points compile. Static role review confirms two
   container-scoped Blob Data Contributor assignments to the app identity.

Validation completed 2026-12-08, approximately 19:00 UTC.

## Architecture and context

- MODIFY the existing app `openinnovation-dev`, resource group
  `rg-openinnovation-dev`, North Europe, Visual Studio Enterprise Subscription.
- Retain public GHCR digest-pinned images and Azure Container Apps consumption
  hosting. No ACR. Scale 0-2 replicas, 0.5 CPU / 1 GiB each for bounded FFmpeg
  processing. Storage, version history, network and active compute incur costs.
- Private Standard LRS Blob account, two containers, shared keys/public blobs
  disabled; app user-assigned managed identity gets container-scoped Blob Data
  Contributor. TLS 1.2, encryption at rest, 30-day version/soft-delete retention.
- One JSON aggregate with ETag compare-and-swap, 16 MiB hard limit. SQLite WAL
  locally only. This is a small-event pilot, not the proposed enterprise
  PostgreSQL design; migration/load gates are documented in the delivery guide.
- Single-tenant Entra OIDC authorization code + PKCE, signed HttpOnly cookies,
  explicit bootstrap admin object ID. OIDC credential and signing key are
  secure ARM parameters stored as Container App secrets, never checked in.
- Production fails closed without storage/identity configuration; synthetic
  login is disabled regardless of DEV_AUTH.
- Use existing subscription/region under the user's autonomous deployment
  request. Do not delete resources or change the repository's default branch.

## Progress

- Participant, competition and community code implemented.
- 35 unit/integration tests, all 4 browser scenarios, typecheck and build pass.
- Desktop/mobile evidence inspected; infrastructure prepared using the existing
  Bicep recipe and official ARM schema documentation (docs connector unavailable).
- Entra web application registered for the existing canonical callback URL.
- Linux CI and image-publishing verification passed after pinning the runner to
  Ubuntu 24.04, which is supported by the pinned Playwright version.
- Deployed successfully; live readiness/auth-policy/storage/restart checks pass.
- Operator completed native consent. A fresh sign-in completed the callback;
  authenticated platform API and bootstrap administrator role were verified.
- Created an unpublished synthetic event through the live admin UI, verified
  durable reload and audit, then archived it. No participant intake occurred.

## Deployment evidence (2026-12-08)

- Application source: `db4e7b0` (later commits add only verification tools/docs).
- Build/publish run: https://github.com/webmaxru/OpenInnovation/actions/runs/48138038674
- CI run: https://github.com/webmaxru/OpenInnovation/actions/runs/48138046924
- Image: `ghcr.io/webmaxru/openinnovation@sha256:4d2b5fe7ae620fb91183e00dc9a585db8f373891be2c0e9b79e4e97d955bdc57`
- ARM deployment: `hackathon-platform-release`, `Succeeded`.
- Revision: `openinnovation-dev--0000001`, active and Healthy.
- Endpoint: https://openinnovation-dev.proudsky-1e27135f.northeurope.azurecontainerapps.io
- Actual release parameters revalidated before apply. Secure parameter staging
  and encrypted local credential staging removed after success.
- OIDC credential expiration: 2027-06-06; rotate before expiry.

### Live verification

- Homepage, security headers, liveness and durable readiness: PASS.
- Production synthetic-auth configuration and login rejection: PASS.
- Anonymous projection and unauthorized/cross-origin mutations: PASS.
- Entra discovery, PKCE challenge, canonical callback and protected flow cookie:
  PASS. After operator consent and a fresh flow, real account login completed;
  dashboard, admin role and authenticated event-draft lifecycle: PASS.
- Both app identity role assignments exist on the exact platform/media
  containers. Public blobs and shared keys disabled, TLS 1.2: PASS.
- Versioning and 30-day blob/container soft-delete policies: PASS.
- Live Azure SDK concurrency, fresh-client persistence, version restoration and
  retention of the previous state: PASS on a separate random validation blob.
  Temporary operator role removed after rehearsal. Synthetic historical versions
  follow the retention policy; real application state was not modified.
- Revision restarted successfully; all HTTP/identity-policy checks passed again.
- Runtime dependency audit: zero advisories after upgrading sharp to 0.35.6.
- Desktop/mobile screenshots inspected. Incumbent green/Arial identity retained;
  the font detector's generic saturation warning is not a regression.

### Remaining launch gates

This is a deployed small-event pilot, not an enterprise-complete or
governance-approved public service. See `docs/10-implementation-stages.md` for
unimplemented roadmap features and operational/privacy gates. The native Entra
consent and first administrator sign-in gate is now satisfied. Operator approval
of privacy, retention, access policy, monitoring and representative load remains
necessary before participant intake.

## Validation and deployment

Use the existing Bicep/Azure CLI recipe. Validate application and infrastructure
before deployment. Record actual deployment evidence and remaining operational
limitations; do not equate a demo deployment with approval to collect real data.

## Redesign withdrawn: production returned to the previous design

On 2026-12-10 the owner declined this redesign. It is preserved on this branch
and in a draft pull request; it is not on `main` and not in production.

- `main` was fast-forwarded (no merge, no force) from `c7932ad` to
  `b3342307f224e0e596334bdfba6c77f807967897`, the exact source that was live
  before this release. CI on that commit passed.
- Production was restored with an image-only update to
  `ghcr.io/webmaxru/openinnovation@sha256:1bba2de8f68693d5168c1b918458baf78ab8d370293070f2c4fd1101ef843114`,
  the published image of that source. New revision `openinnovation-dev--0000011`
  is Healthy and Running with one replica and 100% traffic.
- Identity, environment, secret references, ingress/certificate, scaling and
  resource limits were verified unchanged by the guarded update. No
  infrastructure deployment, credential, permission or data change occurred.
- Live checks: landing renders the previous design at 1440 and 390 pixels with no
  overflow or page errors, `/tour`, `/events` and `/api/auth/config` return 200,
  and all nine tracked `public/` assets plus the Open Graph and Twitter images
  match the `main` source byte for byte.
- Redesign image `sha256:2e09578b22040365dcbf4cbbe0abae25b660f76a9d29816af9a7caa425b0351e`
  (source `f8c8dbc`) remains available for redeployment if the owner reverses
  this decision.
