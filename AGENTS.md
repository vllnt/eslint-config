# @vllnt/eslint-config

Strict ESLint flat config for TypeScript projects. Scoped to `@vllnt` npm org.

## Agent instructions

`AGENTS.md` is the sole agent-instruction source for this repository. Do not add
`CLAUDE.md` or `.claude` content.

## Project Structure

```
flat/           ← shipped code (included in npm tarball)
  index.js      ← barrel: re-exports all presets
  base.js       ← base config (TS strict + prettier)
  nextjs.js     ← Next.js preset
  nodejs.js     ← Node.js preset
  react.js      ← React preset
  convex.js     ← Convex preset (an addition with no base rules)
  convex-node.js ← full Convex preset: ignores + nodejs + convex + Convex adjustments
  turbo.js      ← Turborepo preset
  boundaries.js ← Architecture boundaries preset
  playwright.js ← Playwright overlay preset (opt-in)
  ignores.js    ← Shared ignores list
  convex-plugin.js    ← convex-rules ESLint plugin
  convex-rules/       ← 7 custom Convex lint rules
  vllnt-plugin.js     ← vllnt ESLint plugin (on in every language preset)
  vllnt-rules/        ← require-disable-reason, foundation-tsconfig, no-array-method-this-argument
  core/               ← shared config fragments
tests/
  smoke.test.js ← export/shape/hygiene tests (node:test)
  lint-behavior.test.js ← real ESLint runs over tests/fixtures/lint (node:test)
  eslint.js ← the ESLint under test: 9 by default, 10 with LINT_ESLINT=eslint10
  convex-rules.test.js ← custom Convex rule tests (RuleTester)
  vllnt-rules.test.js ← vllnt rules and unused-directive errors through real ESLint, on every language preset
  package-contents.test.js ← npm tarball ships the docs (README, llms.txt, CHANGELOG) and no contributor files
  docs.test.js ← README sections and order, examples, API and errors tables, footer, llms.txt, metadata and TSDoc
scripts/
  test-package.sh ← installs the packed tarball in a clean consumer on ESLint 9 and 10, and on pnpm 12 with the README pnpm 11+ setup (`pnpm test:package`)
  test-package-consumer.mjs ← per-export lint and type checks that test-package.sh runs inside the consumer
  check-package-contents.sh ← tarball allowlist and denylist check run before publish
  test-check-package-contents.sh ← tests for check-package-contents.sh (`pnpm test:scripts`)
tsconfig.json ← `pnpm typecheck` config for tests/*.js and scripts/*.mjs (not shipped)
eslint.config.js ← `pnpm lint`: the package lints flat/ and itself with its own nodejs preset
tsconfig.eslint.json, tsconfig.eslint-types.json ← type information for `pnpm lint` (flat/*.js, flat/*.d.ts)
```

## Commands

| Command | What |
|---------|------|
| `pnpm test` | `pnpm typecheck` and `pnpm lint`, then smoke, lint behavior, Convex rule, package contents and docs tests on ESLint 9, then `pnpm test:eslint10` and `pnpm test:scripts` |
| `pnpm lint` | ESLint with this package's own `nodejs` preset over `flat/` and `eslint.config.js`; must exit 0 |
| `pnpm typecheck` | Strict type check of `tests/*.js` and `scripts/*.mjs` with `tsc` (TypeScript 7) |
| `pnpm test:eslint10` | Smoke, lint behavior and Convex rule tests on ESLint 10 (POSIX shell) |
| `pnpm test:scripts` | Tests for the tarball content check (`scripts/test-check-package-contents.sh`) |
| `pnpm test:package` | Packed tarball in a clean consumer: every `exports` entry loads, lints a clean and a failing sample, and type-checks, on ESLint 9 and 10 with the repository pnpm, and on ESLint 10 with pnpm 12.23.0 and the README pnpm 11+ setup; CI runs it on every pull request and the publish workflow before every publish |
| `pnpm pack --dry-run` | Preview tarball contents |

## Architecture

- Each preset is a flat config array exported from `flat/{preset}.js`
- Config fragments live in `flat/core/{name}.js` and are composed into presets
- `flat/index.js` is the barrel that re-exports all presets
- Custom Convex rules live in `flat/convex-rules/` and are bundled via `flat/convex-plugin.js`
- The `vllnt/*` rules live in `flat/vllnt-rules/` and are bundled via `flat/vllnt-plugin.js`. `flat/core/foundation.js` turns on the foundation guards (`vllnt/require-disable-reason`, `vllnt/foundation-tsconfig`) and `flat/core/unicorn.js` turns on `vllnt/no-array-method-this-argument`, in every language preset. No `vllnt/*` rule can be disabled in code: `vllnt/require-disable-reason` refuses a disable comment that names one
- Shipped code passes `pnpm lint`; a needed `eslint-disable` names its rules and gives a reason after ` -- `
- Tests use `node:test` (no external test runner)
- Every `tests/*.js` and `scripts/*.mjs` file starts with `// @ts-check`; `tsconfig.json` keeps `checkJs` off so the shipped `flat/` sources the tests import are not type-checked; a smoke test fails on any file in its `include` list without that first line
- README.md keeps the section order, footer and tables that `tests/docs.test.js` checks; a new export or a new reported message needs a row in the README API or Errors and fixes table
- A rule override or relaxation needs a fixture that lints clean and a near-miss that still fails, under `tests/fixtures/lint`, checked in `tests/lint-behavior.test.js`

## Conventions

- All rules enforce `error` — never `warn` or `off`
- Presets are arrays — consumers spread them into their flat config
- No TypeScript source — all shipped code is plain JS
- `peerDependencies` for eslint, prettier, typescript
- `dependencies` for all plugins (consumers don't install them separately)
- Before claiming a rule or behavior is inherited from a plugin or composed preset, inspect the lockfile-pinned plugin version (`pnpm-lock.yaml`) and the composed preset source in `flat/`; never assume docs or peer majors match what is loaded

## Publishing

Nothing is published from a local machine. `.github/workflows/publish.yml` uses npm
trusted publishing (OIDC) with provenance and holds no npm token.

- Canary (`@canary`): every push to `main`, or a manual run on `main`.
- Stable (`@latest`): only a pushed `vX.Y.Z` tag on a `main` commit whose `package.json`
  version is `X.Y.Z` and whose `CHANGELOG.md` has a `## [X.Y.Z]` entry. Merging to `main`
  never publishes `@latest`.
