# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [2.5.0] - 2026-12-18

### Changed

- `vllnt/no-array-method-this-argument` replaces `unicorn/no-array-method-this-argument` in `base`, `nodejs`, `react`, `nextjs` and `convexNode`. Unicorn's rule reads no types, so it reported every two-argument call of a method named like an array method, including data-first calls such as `Effect.forEach(items, callback)`, `Option.map(option, callback)` and `Stream.filter(stream, predicate)`, and its `--fix` deleted their callback. With type information the new rule reports only an argument that fills a `thisArg` parameter (arrays, typed arrays, `Array.from`, `Array.fromAsync`) or any such call whose method is `any`; without type information it reports what Unicorn reported, with Unicorn's exceptions (spread arguments, `Array?.from`, and lodash, underscore, Ramda, jQuery, `React.Children` and `Vue.filter` calls). It suggests removing the argument, parentheses included, and never fixes code automatically. A project that turned `unicorn/no-array-method-this-argument` off for data-first code can delete that override; a disable comment that named the Unicorn rule now hides nothing, so `reportUnusedDisableDirectives` reports it: delete it.
- Behaviour change: like every `vllnt/*` rule, `vllnt/no-array-method-this-argument` cannot be disabled in code. `vllnt/require-disable-reason` refuses `// eslint-disable-next-line vllnt/no-array-method-this-argument -- <reason>`, where the Unicorn rule it replaces could be disabled with a reason. Pass the callback alone (bind it first if it reads `this`), or turn the rule off in eslint.config for the files that need it.

- Internal: this repository's pnpm overrides move `cross-spawn` to 7.1.2 (GHSA-w3gc-668g-rf8f) and `minimatch` 11.x to 11.0.10 (GHSA-3924-r96c-gp9w) in its own dev and CI installs. Overrides do not reach consumers, and the published presets are unchanged.

## [2.4.0] - 2026-12-07

### Added

- `@vllnt/eslint-config/convex-node` exports `convexNode`, the full config for a Convex backend: the shared ignores, every `_generated/` folder, `nodejs`, `convex`, and the Convex adjustments the README used to ask every project to paste. A project's config is now `[...convexNode]` plus its own ignores. A component's `convex.config.ts`, `schema.ts` and `validators.ts` lint clean with it and need no rule turned off. `convex` alone stays an addition that brings no base rules; a config that uses only `[...convex]` checks almost nothing else, so move it to `convexNode` (expect new errors from the base rules).
- `vllnt/require-disable-reason`, on in `base`, `nodejs`, `react`, `nextjs` and `convexNode`: every `eslint-disable`, `eslint-disable-line` and `eslint-disable-next-line` comment must name its rules and give a reason after ` -- `. A comment such as `// eslint-disable-next-line no-console`, a bare `/* eslint-disable */` or a list that names no real rule, such as `/* eslint-disable "" -- x */` (or only `__proto__`, which ESLint 9 reads as every rule), now fails; write `// eslint-disable-next-line no-console -- <why>`, or fix the code and delete the comment. The reason needs at least one letter. The rule also reports inline configs (`/* eslint no-debugger: "off" */`, `/* global x: writable */`, `/* exported x */`), which changed lint results for the whole file with no reason, and any disable comment that names a `vllnt/*` rule, quoted or not. Move such a setting to eslint.config, or use a reasoned `eslint-disable-next-line`.
- `vllnt/foundation-tsconfig`, on in the same presets: with type information, it reports each type-checking flag of the `@vllnt/typescript` 3.0.1 base tsconfig that the TypeScript program turns off (`strict` and its family, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noUncheckedSideEffectImports`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`, `isolatedModules`). A project that turns one of them off, or does not extend `@vllnt/typescript` and leaves one unset, now fails once per program; extend `@vllnt/typescript`, delete the override and fix the type errors. It reports nothing without type information.

### Changed

- Unused disable comments and inline configs are errors: every language preset sets `linterOptions.reportUnusedDisableDirectives` and `reportUnusedInlineConfigs` to `error` (ESLint warned on the first and ignored the second). A disable comment that hides nothing, or an inline `/* eslint rule: ... */` that sets what the config already sets, now fails; delete it.
- `@typescript-eslint/restrict-template-expressions` allows numbers in every language preset. In `react` and `nextjs` the rule was `{ allowNumber: true }`, which fell back to the rule's defaults and also allowed `any`, booleans, nullish values and `RegExp`; those now fail there as in `base`. Convert them with `String()` or a format call, or handle `null` and `undefined` first.
- `write-good-comments` no longer checks passive voice (API docs say "is returned") and allows the words `only`, `typeof`, `validate` and `purchase`. Weasel words, wordy phrases and the other checks still apply.
- `unicorn/prefer-spread` is off: it rewrote `text.split('')` and `Array.from(text)` to `[...text]`, which `@typescript-eslint/no-misused-spread` rejects. `Array.from(text)` now passes both. Unicorn has no option to skip strings, so its array checks are gone too: `Array#concat`, `Array#slice()` copies and `Array.from(iterable)` are no longer rewritten to spreads.
- Test-file overrides (`max-lines-per-function` and `no-unsafe-member-access` off) match `*.test.*`, `*.spec.*` and `*.e2e.*` with `.ts`, `.tsx`, `.mts`, `.cts`, `.js` and `.mjs`; before, only `.ts` test files got them.
- `nodejs` (and so `convexNode`) allows PascalCase functions in `.tsx` files, as React components; every other name there keeps the full naming rule.
- `convexNode`, compared with the README recipe it replaces: `unicorn/no-null` is off under `convex/` and `src/component/`, since Convex uses `null`; `unicorn/prevent-abbreviations` also allows `Doc`, `paginationOpts` and `numItems`, and the Convex names apply in `src/client/` and `src/react/` too; `for...of` is allowed in Convex sources and test files, where each step often must await the one before, while `for`, `for...in`, `while` and `do...while` still fail with a `no-restricted-syntax` message.
- Internal: `pnpm lint` lints `flat/` with the package's own `nodejs` preset, and `pnpm test` (so CI) runs it. The shipped sources were fixed to pass it: formatting, sorted keys and imports, no `null` returns, no loop statements, typed plugin imports and `defineConfig` from `eslint/config` instead of the deprecated `tseslint.config`. The resolved preset configs are unchanged by that clean-up.
- Internal: this repository's pnpm overrides move `cross-spawn` to 7.1.0 (GHSA-ghv9-86vm-4v8m) and `ws` to 8.23.1 (GHSA-37g9-w4hg-h9qr) in its own dev and CI installs. Overrides do not reach consumers, and the published presets are unchanged.

## [2.3.0] - 2026-12-02

### Changed

- Internal: privacy check gives the same result on macOS as on Linux (unsupported pattern forms are refused instead of silently missing); scripts run on macOS bash 3.2; CI fails red on an invalid private-pattern secret line.
- Internal: `pnpm test:package` also installs the packed package with pnpm 12.23.0 and the `pnpm-workspace.yaml` line from the README Install section, so an install that fails on pnpm 11+ fails CI.

### Fixed

- `no-restricted-syntax` no longer reports `| undefined` on an optional property (`name?: string | undefined`), also inside another property's type (`style: { color?: string | undefined }`). Under `exactOptionalPropertyTypes`, which `@vllnt/typescript` turns on, that spelling is the only way to accept an explicit `undefined`. `name: string | undefined` is still reported (#35).
- `no-restricted-syntax` no longer reports `| undefined` inside a function type or method signature held by a required property: `cb: () => string | undefined`, `cb: (x: string | undefined) => void` and `obj: { m(): string | undefined }` were reported on 2.2.0 and are clean now, since a return or parameter type is not a property (#35).
- `convex-rules/no-query-in-loop` reports a query in an inner loop's iterable, condition or `for` start clause (`for (let i = await ctx.db.get(id); ...)`) inside an outer loop, and a query in a loop's condition or update, since each runs once per iteration. Before, it checked only loop bodies and stopped at the first loop it met. Code that linted clean on 2.2.0 can now fail, so this release is a minor (ESLint semver policy).
- `convex-rules/no-query-in-loop` reports a query in a loop condition or update with its own message, `noQueryInLoopCondition`, which says to fetch the data once before the loop (`Promise.all()` with `.map()` does not help there). A query in a loop body keeps `noQueryInLoop`; a query in an inner loop's iterable or `for` start clause, newly reported, uses it too.
- `react` and `nextjs` lint `.jsx` files. Before, no config object matched `*.jsx`, so `eslint .` skipped every `.jsx` component without a message (only Next.js `app/**/page`, `layout` and `route` `.jsx` files were linted) and reported no React, Hooks or jsx-a11y problem in them. `.jsx` files get the `.tsx` overrides (`max-lines-per-function` 70, function-only naming, `unicorn/filename-case` off, and the rest) and, like `.js` files, must be in a `tsconfig.json` with `allowJs` or be ignored. Code that was skipped on 2.2.0 can now fail; `nodejs` and `base` still lint no `.jsx` file.
- `convex-rules/snake-case-filenames` no longer reports a local Convex component's `convex.config.ts` below `convex/` (such as `convex/components/counter/convex.config.ts`), a name Convex requires; the convex preset exempts that name at any depth, as the README says. `explicit-module-boundary-types` is off there too, as for the root file.
- `convex-rules/snake-case-filenames` no longer tells a dotted name to rename to itself: `user.helpers.ts` now gets `Rename to "user_helpers.ts"`.
- Docs: the README Install command exits 1 on pnpm 11 and 12 with `ERR_PNPM_IGNORED_BUILDS` (`esbuild` comes in through the required `convex` peer of `@convex-dev/eslint-plugin`, also in projects without Convex). Install, Errors and fixes, Compatibility and `llms.txt` now give the setup for each pnpm version: `allowBuilds: { esbuild: false }` in the workspace root's `pnpm-workspace.yaml` on pnpm 11 and later, nothing on pnpm 10.

## [2.2.0] - 2026-11-28

### Added

- ESLint 10 support (#42): every preset is tested on ESLint 9 and 10; ESLint 11 and later are untested. On ESLint 10, `eslint-plugin-react` 7.37.5 and `eslint-plugin-jsx-a11y` 6.10.2 print a peer warning, because their own ranges stop at 9. `@eslint/compat` is a new dependency.
- The npm package ships `CHANGELOG.md` and `llms.txt` next to `README.md`, so coding agents can read docs that match the installed version in `node_modules/@vllnt/eslint-config/`.
- Agent-first docs: the README has When to use, an API table of every export, Common tasks, an Errors and fixes table of every message this package defines and of common setup errors, Limits and gotchas, and Compatibility; `llms.txt` carries the same facts, and every public export has a TSDoc summary in its `.js` and `.d.ts`. The examples ignore `eslint.config.js`, because the presets turn on `projectService` for every linted file and a config file outside any `tsconfig.json` fails to parse.
- `package.json` sets `homepage` (https://oss.vllnt.com/packages/eslint-config), `author`, `funding`, `bugs`, a one-sentence `description` and 12 keywords.

### Changed

- The `eslint` peer range is now `>=9.38.0` (was `>=9`), the highest floor the bundled plugins declare (`eslint-plugin-unicorn` 65.0.1). Upgrade ESLint 9 to 9.38 or later, or use ESLint 10; 9.0 to 9.14 already crashed with `Error while loading rule 'unicorn/catch-error-name'`.
- `engines.node` is now `^20.19.0 || ^22.13.0 || >=24` (was `>=20`), the range `@eslint/compat` 2.1.1 and ESLint 10 declare. Use Node 20.19+, 22.13+ or 24+; Node 20.0 to 20.9 already failed with `SyntaxError: Unexpected token 'with'`.
- Dependencies bumped within their majors (#22): `@convex-dev/eslint-plugin` 5.0.1, `@next/eslint-plugin-next` 16.4.6, `eslint-plugin-perfectionist` 5.14.0 and `eslint-plugin-turbo` 2.11.13.
  - A consumer install still gets `handlebars` 4.7.8 through `eslint-plugin-boundaries` 5 (critical advisories; fixed from Boundaries 7.2.1, #31), `deepmerge-ts` 7 through `eslint-plugin-functional` 10.0.1 (GHSA-ggr8-5vv4-36mx) and `minimatch` 10 through `@convex-dev/eslint-plugin` (GHSA-g3hv-75wg-m249). This repository's `pnpm audit` is clean only through pnpm overrides, which do not reach consumers. The packages run only inside ESLint; whether lint input can reach the vulnerable code is not verified.
  - Held majors: `@eslint/js` 10 (drops ESLint 9), `eslint-plugin-unicorn` 66 to 80 (need ESLint >= 10.4) and `eslint-plugin-boundaries` 6 and 7 (change what the preset reports, #31).
- Internal: CI privacy and tarball checks, packed-package tests on pull requests and publishes, and more ESLint 9/10 and docs tests. Canary versions now sort above the current stable, and the published `package.json` no longer carries the `pnpm` minimum release age keys. CI and publish set up pnpm through Corepack instead of an outside action, and the packed-package test runs as its own job next to the other tests (every publish still waits for both); the privacy guard's GitHub actions are pinned to commits.
- Internal: a smoke test fails when a shipped config sets a rule to `warn`.

### Fixed

- On ESLint 10, every preset built on the base rules (the root entry, `base`, `react`, `nextjs` and `nodejs`) crashed: `write-good-comments` with `context.getSourceCode is not a function`, and `eslint-plugin-react` with `contextOrFilename.getFilename is not a function`. The rules of `eslint-plugin-write-good-comments`, `eslint-plugin-react` and `eslint-plugin-css-modules` now run through `fixupRule` from `@eslint/compat`, replaced in place, so a config that registers its own `eslint-plugin-react` next to a preset keeps working. Rule results on ESLint 9 are unchanged.
- `convex-rules/snake-case-filenames` reported `convex/types.d.ts` and suggested renaming it to the same name. A `.d.ts` file is now named by the part before `.d.ts`, and the suggested name turns camelCase into snake_case (`myTypes.d.ts` to `my_types.d.ts`, `myFile.ts` to `my_file.ts`).
- `convex-rules/snake-case-filenames` decided "under `convex/`" and "under `_generated/`" from the absolute path, so in a checkout inside a folder named `convex` it also checked `src/component/`, and inside a folder named `_generated` it checked nothing. It now uses the path below the directory ESLint runs in: `convex/` and nested folders such as `packages/x/convex/` are still checked, and running ESLint from inside `convex/` itself no longer checks file names there.
- Docs: the Quick start says the config file is an ES module (set `"type": "module"`, or name it `eslint.config.mjs`); the "Lint a Convex backend" example ignores `convex/_generated/**`, which Convex excludes from its `tsconfig.json` and starts with `/* eslint-disable */`, so `eslint .` no longer fails on it; Limits says no rule is set to `warn` and names the two warnings that still print; the boundaries warning row says it prints to stdout.

### Known gaps

- Still open for 3.0.0 (#31), because each fix would fail code that lints clean today. In React and Next.js, `.tsx` and `*.decorator.ts` files check only function names, and so do `*.decorator.ts` files in Node.js. Next.js `app/api/**/route.*` drops the enum and `| undefined` bans. css-modules is registered with no rule on. `snake-case-filenames` skips `src/component/`.

## [2.1.0] - 2026-11-17

### Added

- TypeScript declarations for every preset entry point, so TypeScript consumers no longer get TS7016 on `import { nextjs } from "@vllnt/eslint-config"` or the subpath imports under `strict`. A type-check test covers every export.
- `@vllnt/eslint-config/playwright`, an opt-in overlay for `**/tests/e2e/**/*.{spec,setup}.ts`, `**/e2e/**/*.spec.ts` and `**/playwright.config.{ts,mts}`. It turns off `functional/no-loop-statements` and `max-lines-per-function` there and stops checking object literal key names in `@typescript-eslint/naming-convention`; every other rule, including `write-good-comments` and `unicorn/prevent-abbreviations`, stays on. Spread it after a language preset (`[...nextjs, ...playwright]`).
- `@vllnt/eslint-config/ignores`, a shared list of tool output to ignore (`coverage/`, `playwright-report/`, `test-results/`, `.turbo/`, `.worktrees/` at any depth; `dist/` and `build/` at the config root), so repos stop copying and drifting from the same list (part of #16; the React Native entry and the formatter choice remain open).
- Lint-behavior tests that run real ESLint over fixture files with the Node API, covering the Next.js route handler conventions, the Playwright overlay and the ignores, each with a clean fixture and a near-miss that must still fail (part of #4; the base, nodejs, react and convex presets still need their own lint runs).

### Fixed

- Convex `standard-filenames` and `namespace-separation` now accept `node_actions.ts` for actions that run in the Node.js runtime.
- Convex custom rules (`standard-filenames`, `namespace-separation`, `snake-case-filenames`, `no-bare-v-any`) now normalise Windows path separators, so `queries.ts`-style files are no longer reported as misplaced on Windows.

### Changed

- Next.js preset: route files (`app/**/route.{js,jsx,ts}`) accept `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE` and `OPTIONS` as exported function names through a narrow `@typescript-eslint/naming-convention` selector, so apps no longer turn the rule off for them. Any other name still follows the base convention, and `functional/no-loop-statements` stays on in route handlers. `route.tsx` keeps the `.tsx` naming rule, which already accepts PascalCase functions such as `GET` and JSX helpers.
  - Under `app/api/**/route.*`, `@typescript-eslint/naming-convention` stays off, as before. The exported-function allowlist there now also accepts `HEAD`, `PATCH`, `OPTIONS` and `generateStaticParams`, which it used to reject. Turning the naming rule on there is tracked for 3.0.0 in #31.
- Every preset: object and type property names that need quotes (`'content-type'`, `'@type'`, `'x-default'`) are exempt from `@typescript-eslint/naming-convention`, because an external format fixes their spelling. Names that do not need quotes (`user_id`) are still checked.
- Next.js preset: ignore `.next/`, `out/`, `build/` and `next-env.d.ts` by default, as Next.js does.

- typescript-eslint 8.73.0 adds `@typescript-eslint/no-unsafe-class-instance-assignment`
  to `strictTypeChecked`; it stays off so the upgrade adds no errors. Turning it on is
  tracked for 3.0.0 in #31.
- Upgrade dependencies: `typescript-eslint` 8.73.0, `@next/eslint-plugin-next` 16.4.3,
  `eslint-plugin-functional` 10.0.1, `eslint-plugin-perfectionist` 5.13.0,
  `eslint-plugin-prettier` 5.5.7, `eslint-plugin-turbo` 2.11.10,
  `eslint-plugin-simple-import-sort` 14.0.0, `eslint-plugin-unicorn` 65.0.1 and `@convex-dev/eslint-plugin` 5.0.0;
  refresh the lockfile. The `typescript-eslint` upgrade enables two more strict
  rules at error level: `@typescript-eslint/no-generated-empty-object-type` and
  `@typescript-eslint/no-unsafe-enum-assignment`. Peer dependency ranges are
  unchanged; `eslint` and `@eslint/js` stay on 9.
  The `eslint-plugin-unicorn` upgrade (62 to 65) can report errors on code that passed
  2.0.0; `eslint --fix` fixes both cases seen in vllnt consumers:
  `unicorn/numeric-separators-style` now checks the digits after the decimal point
  (`0.040_45` becomes `0.04045`), and `unicorn/prefer-set-has` flags more constant
  arrays that are only used for membership checks (`['ui', 'dig'].includes(slug)`
  becomes a `Set` with `.has()`).

- Run the org leak gate on pull requests and pushes to main to block secrets and private references.

- Test on the patched Node 22.23.4 and 24.22.1 in CI instead of end-of-life Node 20, and publish with Node 24.22.1 from `.node-version` (October 2026 security release). `engines.node` is unchanged.
- Correct README preset guidance and security release-line documentation; remove
  `llms-full.txt` and retain `llms.txt` as the maintained LLM documentation index.
- Publish `@latest` only from a pushed `vX.Y.Z` tag on `main` (version and changelog entry must match) instead of on every version change; pin workflow actions to commit SHAs, use least-privilege permissions, and enforce pnpm 10 install policies (minimum release age, blocked install scripts).
- Test every custom Convex rule and assert that every configured rule id resolves to a registered rule in each preset, so a plugin upgrade that removes a rule fails CI instead of crashing consumers.
- Consolidate repository contributor guidance in `AGENTS.md` and enforce that it remains the sole agent instruction surface.
- Document ESLint Config Inspector, aggregate rule timing, granular per-file stats, and repeatable profiling practices.
- Require agents to verify inherited rules against the lockfile-pinned plugin version and the composed preset source in `AGENTS.md`.

### Removed

- The `eslint-config-prettier` dependency. No preset imported it, so it never disabled a
  rule; lint behavior is unchanged.

### Security

- Pin `typescript-eslint` to 8.73.0, whose `@typescript-eslint/typescript-estree` depends on
  `minimatch` ^11.0.1, so that path no longer installs `minimatch` 10.2.6
  (GHSA-g3hv-75wg-m249, a denial of service through glob pattern amplification, fixed in
  11.0.1). Consumers still get the affected version through `@convex-dev/eslint-plugin`, a
  dependency of this package whatever preset is used: every 5.x release pins
  `@typescript-eslint/*` ~8.58, which needs `minimatch` ^10. Until that plugin updates,
  force the fixed version in the consuming project: `"minimatch@>=7.0.0 <11.0.1": "^11.0.1"`
  under `pnpm.overrides` (as this repository does), `overrides` for npm or `resolutions`
  for Yarn. The glob patterns come from the project's own ESLint and TypeScript
  configuration, so the practical risk is a slow lint run.

## [2.0.0] - 2026-08-31

### Changed

- Require the TypeScript 6 compatibility API (`>=6.0.2 <6.1`) for type-aware
  linting and validate the official side-by-side TypeScript 7 compiler setup.
- Upgrade and pin `typescript-eslint` to `8.68.0` so package managers cannot
  select an unpublished companion package, upgrade `eslint-plugin-functional`
  to its TypeScript 6-compatible major, and refresh compatible lint plugins.
- Upgrade `@convex-dev/eslint-plugin` to `^4.0.0`, retain the four established
  official rules, and apply the Convex preset directly to sandboxed
  `src/component/**` sources.
- Correct the documented Node.js runtime floor to 20.

### Breaking Changes

- TypeScript 5 is no longer supported. Install TypeScript 7 through
  `@typescript/native` and TypeScript 6 under the canonical `typescript` package
  name when using JavaScript-API tooling.
- Sandboxed `src/component/**` sources now receive the official Convex rules
  directly from the preset.

## [1.0.1] - 2026-03-29

### Changed

- CI: auto-release on push to main when new version detected (replaces manual workflow_dispatch)
- CI: enforce CHANGELOG.md updated in every PR with version match check

### Fixed

- Resolve 23 transitive dependency vulnerabilities (1 critical, 14 high, 7 moderate, 1 low) (#12)
- Bump `@convex-dev/eslint-plugin` ^1.1.1 to ^1.2.1
- Bump `eslint` (dev) ^9.39.2 to ^9.39.4
- Add `pnpm.overrides` for `handlebars` (pinned by upstream `@boundaries/elements`)
- Refresh lockfile to resolve minimatch, picomatch, flatted, brace-expansion to patched versions

## [1.0.0] - 2026-03-05

### Added

- Initial release
- 7 presets: Base, React, Next.js, Node.js, Convex, Turbo, Boundaries
- TypeScript-first with `strictTypeChecked` + `stylisticTypeChecked`
- Prettier built-in as lint errors
- 7 custom Convex lint rules bundled as `eslint-plugin-convex-rules`
- Smoke tests with 43 assertions
- CI/CD with GitHub Actions (test + canary publish + release)

[2.5.0]: https://github.com/vllnt/eslint-config/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/vllnt/eslint-config/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/vllnt/eslint-config/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/vllnt/eslint-config/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/vllnt/eslint-config/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/vllnt/eslint-config/compare/v1.0.1...v2.0.0
[1.0.1]: https://github.com/vllnt/eslint-config/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/vllnt/eslint-config/releases/tag/v1.0.0
