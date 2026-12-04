# Repository Guidelines

## What this repository does

This repository publishes a reusable GitHub composite action that deploys applications to Coolify. A workflow supplies a Coolify API token and at least one deployment selector: a resource UUID, a tag, or a pull request number. UUIDs and tags accept comma-separated lists. A tag and a pull request number are mutually exclusive.

The action sends `POST /api/v1/deploy`. By default it returns after Coolify accepts the request. With `waitForDeploy` enabled, it polls the returned deployment UUIDs until all deployments succeed, a deployment fails, or the timeout expires.

## Coolify API contract

When changing request construction, response parsing, or deployment polling, consult the [official Coolify OpenAPI spec](https://github.com/coollabsio/coolify/blob/main/openapi.json). Check the affected behavior against the oldest Coolify version listed in the [README requirements](README.md#requirements). Use the upstream source at that release tag when the schema omits behavior such as terminal deployment statuses.

## Where to make changes

- `action.yml` defines the public inputs and contains the Bash implementation. The runner uses `curl` for API calls and `jq` to parse responses.
- `README.md` documents the inputs, workflow examples, and Coolify version requirements. Update it when changing inputs, defaults, deployment behavior, or compatibility.
- `.github/workflows/release-please.yml` manages releases from `main`. Follow the existing Conventional Commit style, such as `fix:`, `feat:`, or `fix!:` for a breaking fix.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues. For ticket operations, see `docs/agents/issue-tracker.md`.

### Triage labels

For triage state labels, see `docs/agents/triage-labels.md`.

### Domain docs

This is a single-context repo. For glossary and ADR rules, see `docs/agents/domain.md`.
