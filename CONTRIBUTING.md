# Contributing to @vllnt/eslint-config

Thanks for your interest in contributing! This guide covers how to get started.

## Getting Started

1. Fork and clone the repo
2. Install dependencies: `pnpm install`
3. Run tests: `pnpm test` (type check, self-lint, ESLint 9 and 10 runs, docs and script tests)
4. Run `pnpm test:package`: it installs the packed tarball in a clean project, as CI does on every pull request and the publish workflow does before every publish

## Development

### Project Structure

```
flat/           ← shipped code (included in npm tarball)
  index.js      ← barrel: re-exports all presets
  base.js       ← base config (TS strict + prettier)
  nextjs.js     ← Next.js preset
  nodejs.js     ← Node.js preset
  react.js      ← React preset
  convex.js     ← Convex preset
  turbo.js      ← Turborepo preset
  boundaries.js ← Architecture boundaries preset
  playwright.js ← Playwright overlay preset (opt-in)
  ignores.js    ← Shared ignores list
  convex-plugin.js    ← convex-rules ESLint plugin
  convex-rules/       ← 7 custom Convex lint rules
  convex-node.js      ← full Convex preset
  vllnt-plugin.js     ← vllnt ESLint plugin (require-disable-reason, foundation-tsconfig)
  vllnt-rules/        ← the vllnt rules
  core/               ← shared config fragments
tests/
  smoke.test.js ← export/shape/hygiene tests (node:test)
  lint-behavior.test.js ← real ESLint runs over tests/fixtures/lint (node:test)
  eslint.js ← the ESLint under test: 9 by default, 10 with LINT_ESLINT=eslint10
  convex-rules.test.js ← custom Convex rule tests (RuleTester)
  vllnt-rules.test.js ← vllnt rules and unused-directive errors through real ESLint
  package-contents.test.js ← npm tarball ships the docs (README, llms.txt, CHANGELOG) and no contributor files
  docs.test.js ← README sections and order, examples, API and errors tables, footer, llms.txt, metadata and TSDoc
scripts/
  test-package.sh ← installs the packed tarball in a clean consumer on ESLint 9 and 10, and on pnpm 12 with the README pnpm 11+ setup (`pnpm test:package`)
  test-package-consumer.mjs ← per-export lint and type checks that test-package.sh runs inside the consumer
  check-package-contents.sh ← tarball allowlist and denylist check run before publish
  test-check-package-contents.sh ← tests for check-package-contents.sh (`pnpm test:scripts`)
tsconfig.json ← `pnpm typecheck` config for tests/*.js and scripts/*.mjs (not shipped)
eslint.config.js ← `pnpm lint`: flat/ linted with the package's own nodejs preset
tsconfig.eslint.json, tsconfig.eslint-types.json ← type information for `pnpm lint`
```

### Adding a New Preset

1. Create `flat/core/{preset}.js` with the config fragment
2. Create `flat/{preset}.js` that exports the preset array
3. Add the export to `flat/index.js`
4. Add the export path to `package.json` `exports` field
5. Add tests in `tests/smoke.test.js`

An overlay preset (opt-in, like Playwright) adjusts rules that a language preset
registers, so it does not register plugins itself. Mark its entry `overlay: true` in
`PRESETS` in `tests/smoke.test.js` so the rule-id check resolves plugins from `base`.

### Changing What a Preset Allows

Add a fixture under `tests/fixtures/lint/pass` that must lint clean and a near-miss under
`tests/fixtures/lint/fail` that differs in one respect and must still fail, then assert
both in `tests/lint-behavior.test.js`. Fixtures are linted with the real ESLint Node API,
so paths such as `app/api/x/route.ts` matter.

### Adding a New Convex Rule

1. Create the rule in `flat/convex-rules/{rule-name}.js`
2. Register it in `flat/convex-plugin.js`
3. Enable it in `flat/core/convex.js`
4. Add tests

## Pull Requests

- Branch from `main`
- Use conventional commits: `feat(scope):`, `fix(scope):`, `chore(scope):`
- Keep PRs focused — one change per PR
- All tests must pass: `pnpm test`

## Releases

Maintainers only. Every publish runs in `.github/workflows/publish.yml` with npm trusted
publishing and provenance; nothing is published from a local machine.

- Canary (`@canary`): every push to `main` publishes one; a manual run on `main` also works.
- Stable (`@latest`): merge a PR that sets `package.json` `version` and adds a matching
  `## [X.Y.Z]` entry to `CHANGELOG.md`, then push the tag `vX.Y.Z` on that `main` commit.

## Reporting Issues

Open a [GitHub issue](https://github.com/vllnt/eslint-config/issues). Include:
- ESLint and Node.js version
- Your `eslint.config.js`
- The error or unexpected behavior

## Community

- [Discord](https://bntvllnt.com/discord) — questions and discussion
- [X / Twitter](https://bntvllnt.com/x) — updates
- [GitHub](https://bntvllnt.com/github) — issues and PRs
