# Changelog

## [6.0.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v5.0.0...v6.0.0) (2026-12-05)


### ⚠ BREAKING CHANGES

* type Coolify deployment requests and responses with OpenAPI ([#43](https://github.com/ChristopheCVB/coolify-deploy-action/issues/43))

### Features

* improve deployment progress logs ([#45](https://github.com/ChristopheCVB/coolify-deploy-action/issues/45)) ([6ed6e3e](https://github.com/ChristopheCVB/coolify-deploy-action/commit/6ed6e3e04ba3ab2ae18ed6df54041e90988d7568))
* type Coolify deployment requests and responses with OpenAPI ([#43](https://github.com/ChristopheCVB/coolify-deploy-action/issues/43)) ([5d7ee3d](https://github.com/ChristopheCVB/coolify-deploy-action/commit/5d7ee3ddcb6572a4b2e6470821ec66a3a365f0cb))

## [5.0.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v4.0.0...v5.0.0) (2026-12-04)


### ⚠ BREAKING CHANGES

* Supply exactly one of uuid or tag. Pull request previews require uuid with a valid pr number. Self-hosted runners need v2.327.1 or later. For a private Coolify CA, set NODE_EXTRA_CA_CERTS to its PEM file on the action step. Waiting now tracks tagged application deployments, fails on cancelled-by-user, and applies the timeout to the full wait, including API lookups.

### Features

* migrate the Coolify deploy action to TypeScript ([9c2665a](https://github.com/ChristopheCVB/coolify-deploy-action/commit/9c2665a1915194bd4d7fe76ccf7593ce3f9cb015)), closes [#21](https://github.com/ChristopheCVB/coolify-deploy-action/issues/21) [#22](https://github.com/ChristopheCVB/coolify-deploy-action/issues/22) [#23](https://github.com/ChristopheCVB/coolify-deploy-action/issues/23) [#24](https://github.com/ChristopheCVB/coolify-deploy-action/issues/24) [#25](https://github.com/ChristopheCVB/coolify-deploy-action/issues/25)


### Bug Fixes

* address v5 action review feedback ([#32](https://github.com/ChristopheCVB/coolify-deploy-action/issues/32)) ([8e860b8](https://github.com/ChristopheCVB/coolify-deploy-action/commit/8e860b8e6617843d289589be89a31566e0527278))

## [4.0.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v3.1.0...v4.0.0) (2026-09-07)


### ⚠ BREAKING CHANGES

* use POST for the Coolify deploy API request ([#13](https://github.com/ChristopheCVB/coolify-deploy-action/issues/13))

### Bug Fixes

* use POST for the Coolify deploy API request ([#13](https://github.com/ChristopheCVB/coolify-deploy-action/issues/13)) ([4769618](https://github.com/ChristopheCVB/coolify-deploy-action/commit/476961817b0e07f66697a739d1b496fbcccbee23))

## [3.1.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v3.0.1...v3.1.0) (2025-07-18)


### Features

* enhance deployment feedback by including messages and application names in action.yml ([3da8ebe](https://github.com/ChristopheCVB/coolify-deploy-action/commit/3da8ebeb898be7cbb40b4e0dded4f7ab5122a5b0))

## [3.0.1](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v3.0.0...v3.0.1) (2025-07-06)


### Bug Fixes

* update domain input to be optional with a default value in action.yml and README ([b16afe3](https://github.com/ChristopheCVB/coolify-deploy-action/commit/b16afe3645a540b7d52d76850e65ae93938b6f38))

## [3.0.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v2.0.0...v3.0.0) (2025-07-06)


### ⚠ BREAKING CHANGES

* rename app_uuid to uuid for consistency with coolify docs

### Features

* rename app_uuid to uuid for consistency with coolify docs ([6c10c10](https://github.com/ChristopheCVB/coolify-deploy-action/commit/6c10c104d95fff78f12963c6f8211b9b1f4b6b7e))

## [2.0.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v1.3.0...v2.0.0) (2025-07-06)


### ⚠ BREAKING CHANGES

* rename app_uuid to uuid for consistency with coolify docs

### Features

* handle multiple deployments & configurable interval ([#6](https://github.com/ChristopheCVB/coolify-deploy-action/issues/6)) ([48c2dd7](https://github.com/ChristopheCVB/coolify-deploy-action/commit/48c2dd7323f601a7c43b7b206da1bffecfdd0d80))
* rename app_uuid to uuid for consistency with coolify docs ([a99af0d](https://github.com/ChristopheCVB/coolify-deploy-action/commit/a99af0d57000d60ed6d56ae767ac073c35f742c8))

## [1.3.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v1.2.0...v1.3.0) (2025-07-05)


### Features

* **action:** add interval input for deployment waiting ([#4](https://github.com/ChristopheCVB/coolify-deploy-action/issues/4)) ([5b54494](https://github.com/ChristopheCVB/coolify-deploy-action/commit/5b544942dd40fa901f69cb39a4870f298b4bb92b))

## [1.2.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v1.1.0...v1.2.0) (2025-07-05)


### Features

* **action:** add icon and color to deployment action ([32468e2](https://github.com/ChristopheCVB/coolify-deploy-action/commit/32468e2d8166363b11976a2bbcb0087d5b70988a))

## [1.1.0](https://github.com/ChristopheCVB/coolify-deploy-action/compare/v1.0.0...v1.1.0) (2025-07-05)


### Features

* **action:** add icon and color to deployment action ([745dd56](https://github.com/ChristopheCVB/coolify-deploy-action/commit/745dd56fd6a4583166db0f1121a7cf326c436ae2))

## 1.0.0 (2025-07-05)


### Features

* **docs:** Update README ([56fdc44](https://github.com/ChristopheCVB/coolify-deploy-action/commit/56fdc44e08127d94cbd43d6f34e2298c80a8fc46))


### Miscellaneous Chores

* release 1.0.0 ([c3ecd7f](https://github.com/ChristopheCVB/coolify-deploy-action/commit/c3ecd7f57a701860850b27177ec3a1e96cfafc40))
