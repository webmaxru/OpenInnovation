# Hackathon platform deployment

Status: Awaiting approval - stage 5A image-only update; PostgreSQL cutover deferred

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
- The operator was also asked to approve only an image update in the existing
  subscription/region; no answer was available. No Azure mutation, image
  publication, PostgreSQL provisioning or production cutover was performed.
- Previous release evidence below remains historical, not Azure validation of
  this follow-up image. Follow-up approval/validation/deployment remains pending.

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

   - [x] Core validation: CLI/auth, Bicep compilation, ARM validation, what-if.
   - [x] Azure Policy review: no inherited assignments returned for the target.
   - [x] Local build and application tests.
   - [x] Role review: user-assigned app identity has Blob Data Contributor only
     on platform/media containers, sufficient for SDK read/conditional write.
   - [x] Runtime: all Docker stages use Node 24 Alpine; CI uses Node 24;
     package engines require >=24. Container Apps runs the supplied Linux image.

## 7: Validation Proof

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
