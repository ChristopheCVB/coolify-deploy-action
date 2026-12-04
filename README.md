# Deploy to Coolify Action

A reusable GitHub Action for deploying applications to Coolify with optional deployment waiting.

## Usage

### Basic Usage

```yaml
- name: Deploy to Coolify
  uses: christophecvb/deploy-coolify-action@v1
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    uuid: 'your-uuid'
```

### Deploy by Tag

```yaml
- name: Deploy by Tag
  uses: christophecvb/deploy-coolify-action@v1
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    tag: 'v1.0.0'
```

### Deploy by Pull Request

```yaml
- name: Deploy by PR
  uses: christophecvb/deploy-coolify-action@v1
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    uuid: 'your-uuid'
    pr: '123'
```

### Deploy Multiple Tags

```yaml
- name: Deploy Multiple Tags
  uses: christophecvb/deploy-coolify-action@v1
  with:
    token: ${{ secrets.COOLIFY_API_TOKEN }}
    domain: 'your-coolify-domain.com'
    tag: 'v1.0.0,v1.1.0'
```

### Advanced Usage with Waiting

```yaml
- name: Deploy and Wait
  uses: christophecvb/deploy-coolify-action@v1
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
| `uuid` | Resource UUID(s). Comma separated list is also accepted. | ⚠️ No* | - |
| `tag` | Tag name(s) to deploy. Comma separated list is also accepted | ⚠️ No* | - |
| `pr` | Pull request number for deploying a preview. Requires `uuid` | ⚠️ No* | - |
| `force` | Force rebuild (without cache) | ❌ No | `false` |
| `waitForDeploy` | Wait for deployment to complete | ❌ No | `false` |
| `timeout` | Timeout in seconds for deployment waiting | ❌ No | `300` |
| `interval` | Interval in seconds for deployment waiting | ❌ No | `10` |

*Provide either `uuid` or `tag`. Pull request deployments require `uuid` with `pr`.

## Features

- **Multiple Deployment Methods**: Deploy by UUID, tag, or pull request
- **Simple Deployment**: Just trigger a deployment without waiting
- **Deployment Waiting**: Optionally wait for deployment completion
- **Status Monitoring**: Monitors deployment status and provides feedback
- **Timeout Handling**: Configurable timeout for deployment waiting
- **Error Handling**: Proper error handling and exit codes
- **Detailed Logging**: Comprehensive logging for debugging
- **Parameter Validation**: Validates required parameters and prevents conflicts

## Deployment Status

When `waitForDeploy` is enabled, the action waits for every deployment UUID returned by Coolify. If Coolify returns no trackable UUIDs, the action fails. The timeout starts after Coolify accepts the trigger and includes status requests and pauses. After each unfinished polling round, the action waits the full `interval` before polling again if the timeout allows it.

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
        uses: christophecvb/deploy-coolify-action@v1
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
        uses: christophecvb/deploy-coolify-action@v1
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
        uses: christophecvb/deploy-coolify-action@v1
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

- **Triggering a deployment** requires Coolify `v4.0.0-beta.298` or later for `POST /api/v1/deploy`. Use either `uuid` or `tag`. A pull request deployment uses `uuid` with `pr` and requires Coolify `v4.0.0-beta.402` or later. [Deploy route](https://github.com/coollabsio/coolify/blob/v4.0.0-beta.298/routes/api.php#L35) · [Pull request support](https://github.com/coollabsio/coolify/blob/v4.0.0-beta.402/app/Http/Controllers/Api/DeployController.php#L186-L211)
- **Waiting for a deployment** with `waitForDeploy: true` requires Coolify `v4.0.0-beta.307` or later for `GET /api/v1/deployments/{uuid}`. The action tracks UUIDs from both `deployments[]` and `details[]`, so waiting works with UUID and tag deployments. [Status route](https://github.com/coollabsio/coolify/blob/v4.0.0-beta.307/routes/api.php#L51-L53) · [Tag response](https://github.com/coollabsio/coolify/blob/v4.0.0-beta.307/app/Http/Controllers/Api/DeployController.php#L272-L278)
- **API token** with permission to deploy and, if waiting is enabled, to read deployment status. On current Coolify versions these token permissions are `deploy` and `read`. [Coolify API permissions](https://github.com/coollabsio/coolify/blob/v4.7.10/routes/api.php#L161-L165)
- **Runner** with bundled Node 24 support. Self-hosted runners require version v2.327.1 or later.

Coolify `v4.2.0` and later require `POST` for `/api/v1/deploy`. Use `v4.0.0` or later of this action with those Coolify versions. [Coolify v4.2.0 routes](https://github.com/coollabsio/coolify/blob/v4.2.0/routes/api.php#L86-L87) · [Action v4.0.0](https://github.com/ChristopheCVB/coolify-deploy-action/releases/tag/v4.0.0)

## Development

Install [mise](https://mise.jdx.dev/installing-mise.html) v2026.12.3 to match CI.
Mise reads the pinned Node and pnpm versions from `package.json`. The tests use OpenSSL to create a certificate for the local HTTPS mock.

```sh
mise trust
mise install
mise exec -- pnpm install --frozen-lockfile
mise exec -- pnpm lint
mise exec -- pnpm format:check
mise exec -- pnpm build
mise exec -- pnpm test
```
