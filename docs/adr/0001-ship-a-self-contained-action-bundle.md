# Ship a self-contained action bundle

GitHub Actions runs the versioned entry point directly, so callers need a checkout that already contains the action and its runtime dependencies. We commit a single Node 24 bundle built with Rolldown and use the pnpm lockfile to check its reproducibility in CI. When a dependency update changes the bundle, its pull request must include the rebuilt artifact.
