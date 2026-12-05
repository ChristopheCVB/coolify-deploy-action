# Deploy to Coolify Action

A reusable GitHub Action for deploying applications to Coolify with optional deployment waiting.

## Upgrading to v5

Update your workflow to `ChristopheCVB/coolify-deploy-action@v5.0.0` and check the [requirements](#requirements).

- **Runner**. The action uses the runner's bundled Node 24 and ships compiled JavaScript. Your workflow can invoke it directly without setting up Node or installing dependencies.
- **Selectors**. Supply either `uuid` or `tag`. For a pull request preview, supply the application `uuid` and `pr`. The action rejects unsupported combinations before contacting Coolify.
- **Waiting by tag**. Waiting tracks deployment UUIDs from both `deployments[]` and `details[]`. The action fails when Coolify returns no trackable UUIDs.
- **Cancellation and timeout**. `cancelled-by-user` fails the wait immediately. The timeout starts after the accepted trigger and includes status requests and pauses, so a slow status request can hit the deadline.

## Usage

### Basic Usage

```yaml
- name: Deploy to Coolify
  uses: ChristopheCVB/coolify-deploy-action@v5.0.0
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    uuid: 'your-uuid'
```

### Deploy by Tag

```yaml
- name: Deploy by Tag
  uses: ChristopheCVB/coolify-deploy-action@v5.0.0
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    tag: 'v1.0.0'
```

### Deploy by Pull Request

```yaml
- name: Deploy by PR
  uses: ChristopheCVB/coolify-deploy-action@v5.0.0
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    uuid: 'your-uuid'
    pr: '123'
```

### Deploy Multiple Tags

```yaml
- name: Deploy Multiple Tags
  uses: ChristopheCVB/coolify-deploy-action@v5.0.0
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    tag: 'v1.0.0,v1.1.0'
```

### Advanced Usage with Waiting

```yaml
- name: Deploy and Wait
  uses: ChristopheCVB/coolify-deploy-action@v5.0.0
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    uuid: 'your-uuid'
    force: true
    waitForDeploy: true
    timeout: 600
    interval: 20
```

## Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `token` | Coolify API token | ✅ Yes | - |
| `domain` | Coolify domain (without https://) | ❌ No | `app.coolify.io` |
| `uuid` | Resource UUID or comma-separated list of UUIDs. Use an application UUID for a pull request preview. | Required unless using `tag` | - |
| `tag` | Coolify tags as a comma-separated list or a single tag | Required unless using `uuid` | - |
| `pr` | Pull request number for a preview deployment with `uuid`. Use a decimal integer from 1 to 2,147,483,647. | ❌ No | - |
| `force` | Force rebuild without cache. Use `1`, `true`, `on`, or `yes` (case-insensitive) to enable. | ❌ No | `false` |
| `waitForDeploy` | Wait for every tracked deployment to complete | ❌ No | `false` |
| `timeout` | Wait deadline in seconds after Coolify accepts the trigger | ❌ No | `300` |
| `interval` | Pause in seconds after each unfinished polling round | ❌ No | `10` |

## Deployment Status

By default, the action succeeds when Coolify returns HTTP 200. It allows up to one second for response diagnostics after acceptance. When `waitForDeploy` is enabled, the action waits for each distinct, usable deployment UUID in Coolify's response, including tag deployment details. If Coolify returns no trackable UUIDs, the action fails. The timeout starts after Coolify accepts the trigger and includes status requests and pauses. If waiting is enabled, invalid timeout and interval values cause the action to fail before starting a deployment. After each unfinished polling round, the action waits the full `interval` before polling again if the timeout allows it.

The action logs when it requests a deployment and includes any short messages Coolify returns. With `waitForDeploy` enabled, it logs status changes by application name (or deployment UUID), shows a progress bar when tracking multiple deployments, and prints a heartbeat after 30 seconds without an update. Enable [GitHub Actions step debug logging](https://docs.github.com/en/actions/how-tos/monitor-workflows/enable-debug-logging#enabling-step-debug-logging) to see raw trigger response details and status lookup diagnostics.

### Successful Statuses
- `successful` - Deployment completed successfully ✅
- `finished` - Deployment finished successfully ✅

### Failed Statuses
- `failed` - Deployment failed ❌
- `cancelled` - Deployment was cancelled ❌
- `cancelled-by-user` - Deployment was cancelled by a user ❌
- `skipped` - Deployment was skipped ❌

### In Progress Statuses
- `running` - Deployment is currently running ⏳
- `pending` - Deployment is pending ⏳
- `queued` - Deployment is queued ⏳
- `in_progress` - Deployment is in progress ⏳
- `processing` - Deployment is being processed ⏳

### Unknown Statuses
- The action retries unsuccessful status lookups and unknown statuses until the timeout expires. ⚠️

## Example Workflows

### Release Deployment

```yaml
name: Deploy on Release

on:
  release:
    types: [published]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Deploy Application
        uses: ChristopheCVB/coolify-deploy-action@v5.0.0
        with:
          token: ${{ secrets.COOLIFY_API_TOKEN }}
          domain: ${{ vars.COOLIFY_DOMAIN }}
          tag: ${{ github.ref_name }}
          force: false
          waitForDeploy: true
          timeout: 600
          interval: 20
```

### Pull Request Deployment

```yaml
name: Deploy PR

on:
  pull_request:
    types: [opened, synchronize]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Deploy PR
        uses: ChristopheCVB/coolify-deploy-action@v5.0.0
        with:
          token: ${{ secrets.COOLIFY_API_TOKEN }}
          domain: ${{ vars.COOLIFY_DOMAIN }}
          uuid: ${{ vars.COOLIFY_APP_UUID }}
          pr: ${{ github.event.number }}
          force: true
          waitForDeploy: true
          timeout: 300
          interval: 10
```

### Manual Deployment

```yaml
name: Manual Deploy

on:
  workflow_dispatch:
    inputs:
      uuid:
        description: 'Application UUID'
        required: true
      force:
        description: 'Force rebuild'
        required: false
        default: false

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Deploy Application
        uses: ChristopheCVB/coolify-deploy-action@v5.0.0
        with:
          token: ${{ secrets.COOLIFY_API_TOKEN }}
          domain: ${{ vars.COOLIFY_DOMAIN }}
          uuid: ${{ github.event.inputs.uuid }}
          force: ${{ github.event.inputs.force }}
          waitForDeploy: true
          timeout: 600
          interval: 20
```

## Requirements

- **Coolify v4.7.10 or later** for all deployment modes. [Coolify v4.7.10](https://github.com/coollabsio/coolify/releases/tag/v4.7.10)
- **Coolify API token** with access to the target resources. The token needs `deploy` permission to trigger deployments and `read` permission when `waitForDeploy` is enabled. [Coolify API permissions](https://github.com/coollabsio/coolify/blob/v4.7.10/routes/api.php#L161-L165)
- **GitHub Actions runner** with bundled Node 24 support. Self-hosted runners require version `v2.327.1` or later. [GitHub Actions runner v2.327.1](https://github.com/actions/runner/releases/tag/v2.327.1)
- **Private TLS CA**. If your Coolify server uses a private certificate authority, set `NODE_EXTRA_CA_CERTS` in the action step's `env` to the path of a PEM file containing the CA certificate on the runner. [Node 24 certificate configuration](https://nodejs.org/download/release/v24.4.0/docs/api/cli.html#node_extra_ca_certsfile)

## Development

Install a recent stable [mise](https://mise.jdx.dev/installing-mise.html). CI selects the latest stable mise release at least 24 hours old.
Mise reads the pinned Node and pnpm versions from `package.json`. pnpm selects dependencies that were published at least seven days ago. The tests use OpenSSL to create a certificate for the local HTTPS mock.

```sh
mise trust
mise install
mise exec -- pnpm install --frozen-lockfile
mise exec -- pnpm lint
mise exec -- pnpm format
mise exec -- pnpm typecheck
mise exec -- pnpm build
mise exec -- pnpm test
```

Run `pnpm lint:fix` or `pnpm format:fix` to apply fixes. Commit `dist/index.js` after rebuilding changes to the runtime code or its dependencies. The [bundling decision](docs/adr/0001-ship-a-self-contained-action-bundle.md) explains how the action is distributed.

### Regenerate the Coolify API declarations

1. Pick the latest stable version from the [Coolify releases](https://github.com/coollabsio/coolify/releases) and resolve its tag to a full commit SHA.
2. Update the commit in `scripts/generate-openapi.mjs`, then run `mise exec -- pnpm generate:openapi`.
3. Review the diff in `src/coolify-openapi.d.ts` alongside the deploy controller and status handling at that commit. Check behavior the spec may omit, including the `details` returned for tag deployments.
4. Run lint, format, typecheck, build, and the tests using the commands above. Commit the regenerated declarations with the updated pin.

The action and HTTPS mock use the checked-in declarations. Only regeneration downloads the spec.
