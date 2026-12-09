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

For five additional public events with realistic timelines, teams and submissions,
plus a read-only guided tour, see the
[optional demo dataset and add/remove commands](../test-data/README.md).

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

The only sign-in without Entra is the optional [guided tour](../test-data/README.md#guided-tour).
`POST /api/auth/demo` (same-origin) issues a two-hour session for a persona
listed in the installed demo manifest, never for a real or admin account. The
server refuses every write from such a session, and a manifest digest seals the
demo records against everyone else. Removing the demo deletes the persona
accounts, so their sessions fail the per-request account check immediately.

Login transactions expire after ten minutes. If consent or account selection
takes longer, the callback returns to the sign-in page with a fresh-start link;
it never reuses an expired authorization code or relaxes state/nonce checks.
Real Entra login, bootstrap administrator access and an unpublished synthetic
event creation/reload/archive were verified on 2026-12-08.

## PostgreSQL migration foundation (opt-in)

The live deployment remains on Blob Storage. PostgreSQL support is a bridge,
not the completed normalized enterprise schema: one row holds the unchanged
aggregate, with `SELECT ... FOR UPDATE`, atomic commit/rollback, bounded pool
size, five-second lock timeout and fifteen-second statement timeout. The
16 MiB limit and serialized-writer constraint remain. State is stored as text
to preserve evidence serialization rather than reordering JSON object keys.

`STATE_STORE=postgres` explicitly selects PostgreSQL. `POSTGRES_URL` must be a
PostgreSQL URL without query/fragment options, supplied through a secret.
Production and non-loopback connections require certificate-verified TLS;
`POSTGRES_CA_CERT` optionally supplies the trusted PEM CA. Loopback development
alone permits plaintext. Never put connection credentials in committed files
or CLI arguments. Blob Storage is still needed for production media.

Application startup never creates tables, seeds accounts or overwrites data.
Initialize using a separate migration identity; runtime needs only `SELECT`
and `UPDATE` on `public.oi_state`, not schema creation or database ownership.
Missing/uninitialized/unsupported state fails readiness and requests closed.
Connection failures never fall back to another store.

### Cutover procedure (approval required; not executed on production)

1. Approve expected load, current Azure pricing/budget, managed PostgreSQL
   region/network/TLS, backup/RPO policy, secrets and operator access. The
   current Bicep recipe does not provision or select PostgreSQL.
2. Freeze **all** application writers, including OIDC account creation and
   media metadata writes, before exporting `platform/state.json`. Merely
   closing event windows is insufficient. Retain the source blob's ETag,
   version and independently recorded SHA-256; inventory referenced media.
3. Store the exact UTF-8 snapshot in an access-controlled local file. Set
   `POSTGRES_URL` securely for the migration role, then run:

   ```powershell
   npm run migrate:postgres -- C:\secure\snapshot.json <recorded-sha256>
   ```

4. The importer validates checksum/format/size, imports in one transaction
   only into an uninitialized destination, and verifies a fresh read. It
   preserves IDs, session versions, submissions, receipts, scores and audit.
   Re-running never overwrites an existing destination, even if a previous
   import succeeded but its acknowledgment was lost.
5. Before reopening traffic, independently compare source ETag/checksum and
   target revision/evidence, validate media references and restore rehearsal,
   then configure `STATE_STORE=postgres` and the runtime connection secret on
   every replica. Verify readiness, existing login, writes, reads and restart.
   Never run mixed Blob/PostgreSQL writers or dual-write.
6. Before new writes, rollback can restore the old configuration. After new
   PostgreSQL writes, the old Blob is stale: freeze writes and reconcile or
   migrate a verified current snapshot before any rollback. Retain both data
   stores according to the approved policy; do not blindly restore older data.

Tests use a separate loopback PostgreSQL 17 service in CI. Set
`TEST_POSTGRES_URL` to a disposable local server with `CREATEDB` permission,
then run `npm run test:postgres` and `npm run test:e2e:postgres`. Each runner
creates a uniquely named database and deletes only that test database on exit.
The browser suite uses synthetic accounts and private local media. The
migration CLI itself is executed by the integration test.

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

- Existing Container Apps environment/app, 1-2 replicas, 0.5 vCPU / 1 GiB per
  replica, HTTPS only. One replica always runs, so there are no cold starts;
  set `minReplicas` to 0 to scale to zero instead.
- A user-assigned managed identity with Blob Data Contributor scoped to the
  application's `platform` and `media` containers.
- Private Standard LRS Blob Storage, shared keys disabled, versioning and
  30-day soft delete. Old versions expire after 30 days; current data does not.
- `/api/health` for liveness and `/api/ready` for durable-storage readiness.

The app uses ETag-conditional transactions on `platform/state.json`, not
ephemeral container storage. Storage/network/version history and compute incur
charges; the always-on replica is billed at the idle rate (about $12/month in
North Europe) when it serves no requests. The current environment has no
persisted log collection; configure retained monitoring/budgets before live
participant intake. No recurring ACR charge is added.

### Custom hostname (optional)

For a new environment, deploy the app on its generated Azure hostname first.
For an existing app, do not redeploy the foundation just to add a hostname.
Set `$app`, `$rg`, `$environment` and `$domain` for the target deployment.

1. Create a **DNS-only CNAME** for `$domain` pointing directly to the app's
   `ingressFqdn` output, and a **TXT** at `asuid.$domain` containing its
   `customDomainVerificationId` output. For an existing app, read these from
   `properties.configuration.ingress.fqdn` and `properties.customDomainVerificationId`
   with `az containerapp show`. Keep both records and the Cloudflare proxy off
   so Azure can validate ownership and renew TLS.
2. Once public DNS resolves, add the hostname and issue/bind the managed certificate:

   ```powershell
   az containerapp hostname add -g $rg -n $app --hostname $domain
   az containerapp hostname bind -g $rg -n $app --hostname $domain --environment $environment --validation-method CNAME
   ```

3. Check HTTPS on `/api/ready`. Add `https://<domain>/api/auth/callback` to the
   Entra application's **Web** redirects without removing existing URIs. Then
   switch only the canonical origin with
   `az containerapp update -g $rg -n $app --set-env-vars "APP_ORIGIN=https://$domain"`.
   Use the new hostname for sign-in and writes; cookies are host-specific.
4. For subsequent Bicep deployments, set `appOrigin` to `https://<domain>` (no
   trailing slash) and `managedCertificateName` to the final segment of the
   bound `certificateId` from `az containerapp hostname list -g $rg -n $app`.
   The current deployment stores these two non-secret settings in
   [`.azure/dev-domain.json`](../.azure/dev-domain.json). Pass this file **after**
   the base parameters, e.g. `--parameters @base.json @.azure/dev-domain.json`
   (quote the `@...` arguments in PowerShell). Other environments can supply
   their own values or omit the certificate for the default Azure hostname.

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
node scripts\verify-deployment.mjs https://openinnovation.salnikov.no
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
