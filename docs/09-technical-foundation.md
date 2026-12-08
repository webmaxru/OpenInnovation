# Technical foundation

This is the first implementation slice, not the R1 operational pilot. It adds a
small Next.js application, a health endpoint, a production container image, CI
checks, and an Azure Container Apps deployment template.

## Run locally

Requirements: Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The health endpoint is `GET /api/health` and
returns `{"status":"ok"}`. Use `npm run lint`, `npm run typecheck`, and
`npm run build` for local verification.

## Build and deploy to Azure

Images are published to **GitHub Container Registry (GHCR)**, not Azure Container
Registry. The `Publish container image` workflow builds the Linux/amd64 production
image, runs a container smoke test, and publishes
`ghcr.io/webmaxru/openinnovation:sha-<full-commit-sha>`. It runs on pushes to
`main`, `container-*` tags, or manual dispatch once the workflow is on the default
branch. Its `image-reference` artifact contains the immutable digest reference
to deploy. Publishing uses the workflow's `GITHUB_TOKEN`; no registry password
is committed or needed for the build.

Check the GHCR package's actual visibility independently of repository visibility;
do not assume it is public or private. The workflow does not change package
visibility. Already-public packages support anonymous Azure pulls. Changing a
private package to public requires an explicit decision by the package owner.
For private packages, use a dedicated classic token with only `read:packages`
and access to the package. Do not persist a broad repository-write or
package-write token in the running app just to make deployment easier.

After downloading the image-reference artifact, deploy the digest with Azure CLI.
The subscription-scoped entry point creates the resource group and invokes the
app template; it does not require the resource group to exist:

```sh
az login
az deployment sub create \
  --subscription <subscription-id> \
  --location <azure-region> \
  --template-file infra/deploy.bicep \
  --parameters resourceGroupName=<resource-group> location=<azure-region> \
    appName=<unique-lowercase-name> \
    image=ghcr.io/webmaxru/openinnovation@sha256:<digest>
```

For a private package, additionally supply `registryUsername` and the secure
`registryPassword` parameter through a protected deployment mechanism (for
example, an ephemeral ARM parameters file populated from a secret environment
variable). Never put the token in source control, command history, logs, or
deployment outputs. The template stores it as a Container Apps secret and uses
`passwordSecretRef` for GHCR authentication. Keep the token valid for future
scale-from-zero and revision starts, not just initial deployment.

Validate the template and review `az deployment sub what-if` before creating
resources. The deployment returns an HTTPS app URL; check both the homepage and
`/api/health`, plus the revision's health, after deployment.

For an existing resource group managed separately, `infra/main.bicep` remains
available for resource-group-scoped deployments.

The template creates only a Consumption-plan Container Apps environment and
one externally reachable web app. It sets minimum replicas to zero, caps
scale-out at two by default, uses a small 0.25-vCPU/0.5-GiB container, and
disables environment log collection to avoid an always-on logging bill. The
first request after scale-to-zero can be slower while a replica starts. Increase
the replica minimum and enable appropriately retained logs before a production
pilot; both choices can add recurring cost.

The app has no sign-in or participant-data endpoints yet. It is not ready for
real users or sensitive information. Authentication, PostgreSQL, private
object storage, durable jobs, secrets, audit, backup/recovery, and monitoring
remain future work. Publishing an image does not provision Azure resources;
the Azure deployment is a separate, explicit operation.

## Idle-cost boundary

Container Apps Consumption incurs no replica resource charges when the app
scales to zero. This does **not** make a complete application free while idle:
HTTP requests, networking, data services, backups, logs, and
other provisioned resources can still cost money. Azure's monthly Consumption
free grants are subscription-scoped and can change; confirm current pricing
for the chosen region and subscription. This deployment does not create an
Azure Container Registry or incur its recurring registry charge. GHCR remains
subject to [GitHub Packages billing](https://docs.github.com/billing/managing-billing-for-github-packages/about-billing-for-github-packages);
do not assume all GitHub storage or Actions usage is permanently free.

PostgreSQL Flexible Server is not included in this stage. For disposable
development environments, Azure supports manually stopping its compute; the
server can automatically start again after seven days, and storage/backups can
continue to incur charges. A stopped database also makes the app unavailable
until it is started. Do not use manual stop/start as an operational strategy
for a live event. Production database sizing, network isolation, durability,
backup, and recovery need explicit decisions before data is stored.

References: [Container Apps billing](https://learn.microsoft.com/azure/container-apps/billing),
[Container Apps scaling](https://learn.microsoft.com/azure/container-apps/scale-app),
[PostgreSQL Flexible Server stop/start](https://learn.microsoft.com/azure/postgresql/configure-maintain/how-to-stop-server).

## Next milestone

Resolve the pilot identity provider and organization access policy, then add
managed OIDC and the organization/event-scoped authorization foundation before
building participant, admin, or judge workflows. Follow the P0 dependency order
in [the delivery backlog](07-delivery-and-verification.md).
