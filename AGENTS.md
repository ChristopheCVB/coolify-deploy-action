# Repository Guidelines

## What this repository does

This GitHub Action deploys applications to Coolify using Node 24. Workflows supply a Coolify API token and either a UUID or a tag. Both selectors accept comma-separated lists. Deploying a pull request preview requires the application UUID and pull request number.

The action sends `POST /api/v1/deploy`. By default it returns after Coolify accepts the request. With `waitForDeploy` enabled, it polls the returned deployment UUIDs until all deployments succeed, a deployment fails, or the timeout expires.

## Coolify API contract

When changing request construction, response parsing, or deployment polling, consult the [official Coolify OpenAPI spec](https://github.com/coollabsio/coolify/blob/main/openapi.json). Check the affected behavior against the minimum Coolify version for that deployment mode in the [README requirements](README.md#requirements). Use the upstream source at that release tag when the schema omits behavior such as terminal deployment statuses.

## Where to make changes

- `action.yml` defines the public inputs and points the runner at `dist/index.js`. Edit the implementation in `src/index.ts` and commit the rebuilt JavaScript. Follow the [README development steps](README.md#development) to check the change.
- `README.md` documents the inputs, workflow examples, and Coolify version requirements. Update it when changing inputs, defaults, deployment behavior, or compatibility.
- `.github/workflows/release-please.yml` manages releases from `main`. Follow the existing Conventional Commit style, such as `fix:`, `feat:`, or `fix!:` for a breaking fix.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues. For ticket operations, see `docs/agents/issue-tracker.md`.

### Triage labels

For triage state labels, see `docs/agents/triage-labels.md`.

### Domain docs

This is a single-context repo. For glossary and ADR rules, see `docs/agents/domain.md`.
