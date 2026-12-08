# Technical setup and operations

See [implementation stages](10-implementation-stages.md) for delivered features
and the distinction between a hosted pilot and the enterprise roadmap.

## Local rehearsal

Requirements: Node.js 24 or newer, npm, FFmpeg and FFprobe on PATH for videos.
Copy `.env.example` to `.env.local`, generate a random signing secret with the
command in that file, and set `SESSION_SECRET`. Then:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`. With `DEV_AUTH=1`, the sign-in page exposes five
**synthetic local-only** identities. Alex configures events and chairs judging;
Sam and Robin build projects; Jordan judges; Casey independently publishes.
Create separate browser profiles for realistic role separation.

Data survives restarts in `.data\platform.sqlite`; media is in `.data\media`.
Do not use real participant data in rehearsals. Production unconditionally
rejects local sign-in and SQLite fallback, even when `DEV_AUTH=1`.

```powershell
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Playwright starts and stops its own isolated test server and uses temporary
synthetic data. Browser evidence is under `test-results`. CI uses Node 24 and
installs Chromium/FFmpeg.

## Authentication and authorization

Register a single-tenant Entra **web** application with redirect URI
`https://<canonical-host>/api/auth/callback`. No Graph permission is required:
only `openid profile` scopes. Set `OIDC_CLIENT_ID`, `OIDC_TENANT_ID`,
`OIDC_CLIENT_SECRET`, `APP_ORIGIN` and a random `SESSION_SECRET`.
`BOOTSTRAP_ADMIN_OBJECT_ID` identifies the trusted initial administrator by
validated Entra object ID, never by an editable email address.

Sessions last eight hours and use signed HttpOnly, SameSite=Lax cookies,
Secure in production. Every request rechecks account status/session version.
Event grants are explicit; registration and project membership cannot grant
organizer/judge/publisher rights. Public projections exclude private drafts.
Entra MFA and Conditional Access remain tenant responsibilities.

## Azure deployment

Keep the existing `infra\main.bicep` resource-group recipe, or use
`infra\deploy.bicep` to create the resource group at subscription scope.
Required parameters are `appName`, immutable `image`, `appOrigin`,
`oidcClientId`, `bootstrapAdminObjectId`, secure `oidcClientSecret` and
secure `sessionSecret`; `oidcTenantId` defaults to the deployment tenant.
Subscription deployments additionally require `resourceGroupName` and `location`.

Run Bicep build, ARM validation and what-if before applying. Supply secrets
through an access-controlled ephemeral ARM parameters file or deployment secret
mechanism, never literal command history, source control or logs. `.gitignore`
excludes `*.secret.parameters.json`. Container Apps stores these as secrets,
and the running container receives secret references.

The `Publish container image` GitHub workflow builds a Linux/amd64 image,
smoke-tests it, then publishes the full-SHA tag to GHCR. Its `image-reference`
artifact supplies the immutable digest. Publishing does not deploy Azure.
Feature branches can be explicitly dispatched without merging.

GHCR visibility is independent of repository visibility. Public images use
anonymous pulls. For private images supply `registryUsername` and secure
`registryPassword` using a dedicated read:packages credential; do not reuse a
broad write token. No Azure Container Registry is provisioned.

The template provisions:

- Existing scale-to-zero Container Apps environment/app, 0-2 replicas,
  0.5 vCPU / 1 GiB per replica, HTTPS only.
- A user-assigned managed identity with Blob Data Contributor scoped to the
  application's `platform` and `media` containers.
- Private Standard LRS Blob Storage, shared keys disabled, versioning and
  30-day soft delete. Old versions expire after 30 days; current data does not.
- `/api/health` for liveness and `/api/ready` for durable-storage readiness.

The app uses ETag-conditional transactions on `platform/state.json`, not
ephemeral container storage. Storage/network/version history and active compute
incur charges even when replicas scale to zero. The current environment has no
persisted log collection; configure retained monitoring/budgets before live
participant intake. Cold starts are expected. No recurring ACR charge is added.

## Release and recovery

Verify homepage, health/readiness, unauthorized endpoints, production local-auth
denial, OIDC redirect/cookie flags and revision image digest. Complete real Entra
login with the operator's account before inviting participants. Recheck readiness
after a revision restart.

Before changes, record the previous image digest and storage version. Code
rollback uses the previous compatible digest; do not roll back data casually.
Restoring an older aggregate loses intervening registrations/submissions/reviews.
Stop writes, retain the current blob as evidence, choose a known-good version,
restore using its ETag condition, verify revision/receipts/asset hashes and
permissions, then reopen traffic. Rehearse this in a separate validation blob
before any production restoration. Media IDs are immutable; retain referenced
bytes and their versions with the matching state.

Monitor the aggregate's serialized size, storage failures, retry exhaustion,
CPU/memory during video processing and credential expiration. Rotate the OIDC
secret before expiry. Signing-key rotation intentionally invalidates sessions.
An operator backup role is separate from the app's container-scoped permissions.

## Executed deployment checks

The release verification tools are independent of the deployed application:

```powershell
node scripts\verify-deployment.mjs https://openinnovation-dev.proudsky-1e27135f.northeurope.azurecontainerapps.io
npx tsx scripts\verify-storage.ts https://oig7tunok4vxy6e.blob.core.windows.net/
```

Both have been run against the deployed environment. The first is read-only
apart from starting an unauthenticated login transaction. The second requires
an authorized operator's Azure CLI login and temporary Blob Data Contributor
access on the `platform` container. Allow RBAC to propagate before running.
It writes only a random `validation-*.json` blob, exercises concurrent
transactions and ETag-protected version restoration, then deletes that test
blob. Synthetic versions remain subject to the configured 30-day retention.
It never restores or changes `state.json`. Revoke temporary operator access
afterward. These commands do not bypass interactive Entra consent.

References: [Container Apps billing](https://learn.microsoft.com/azure/container-apps/billing),
[Blob versioning](https://learn.microsoft.com/azure/storage/blobs/versioning-overview),
[Entra authorization code flow](https://learn.microsoft.com/entra/identity-platform/v2-oauth2-auth-code-flow).
