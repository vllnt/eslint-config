#!/usr/bin/env bash
#
# test-package.sh — install the packed tarball into a clean consumer project and
# prove that every package.json export loads, lints and type-checks there: on
# ESLint 9 (the `eslint` devDependency) and ESLint 10 (the `eslint10` alias) with
# the repository's pnpm, and on ESLint 10 with pnpm 12 and the pnpm 11+ setup from
# the README Install section. The checks themselves live in
# scripts/test-package-consumer.mjs.
#
# Usage: bash scripts/test-package.sh
#
# Exit codes: 0 every entry point passed, 1 any step or entry point failed.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# A dependency spec as this repository declares it: devDependencies first, then
# peerDependencies (prettier is only a peer here).
spec() {
  node -e '
    const pkg = require(process.argv[1]);
    const spec = pkg.devDependencies?.[process.argv[2]] ?? pkg.peerDependencies?.[process.argv[2]];
    if (!spec) process.exit(1);
    console.log(spec);
  ' "$ROOT/package.json" "$1" || { echo "FAIL  package.json declares no $1" >&2; exit 1; }
}

ESLINT9="$(spec eslint)"
ESLINT10="$(spec eslint10)"
PRETTIER="$(spec prettier)"
TYPESCRIPT="$(spec typescript)"
NATIVE="$(spec @typescript/native)"
# The consumer lives outside this repository, so pass on the repository's
# minimum release age from pnpm-workspace.yaml.
RELEASE_AGE="$(node -e '
  const yaml = require("node:fs").readFileSync(process.argv[1], "utf8");
  const match = /^minimumReleaseAge:\s*(\d+)\s*$/m.exec(yaml);
  if (!match) process.exit(1);
  console.log(match[1]);
' "$ROOT/pnpm-workspace.yaml")" \
  || { echo "FAIL  pnpm-workspace.yaml sets no minimumReleaseAge" >&2; exit 1; }
# The consumer installs with the repository's pnpm: without a packageManager
# field, Corepack would pick its own default pnpm there.
PACKAGE_MANAGER="$(node -p 'require(process.argv[1]).packageManager ?? ""' "$ROOT/package.json")"
[[ "$PACKAGE_MANAGER" == pnpm@* ]] \
  || { echo "FAIL  package.json sets no pnpm packageManager" >&2; exit 1; }
# pnpm 11 and later fail an install that leaves a dependency's build script
# neither allowed nor denied (esbuild, through the `convex` peer of
# @convex-dev/eslint-plugin). Pinned like the repository's pnpm, at least 7 days old.
LATEST_PNPM="pnpm@12.23.0"
# The pnpm-workspace.yaml line the README Install section tells pnpm 11+ users to add.
README_SETUP="$(node -e '
  const readme = require("node:fs").readFileSync(process.argv[1], "utf8");
  const install = readme.slice(readme.indexOf("\n## Install\n"), readme.indexOf("\n## Quick start\n"));
  const match = /`(allowBuilds: \{[^`]*\})`/.exec(install);
  if (!match) process.exit(1);
  console.log(match[1]);
' "$ROOT/README.md")" \
  || { echo "FAIL  README.md Install names no allowBuilds setting for pnpm 11+" >&2; exit 1; }

(cd "$ROOT" && pnpm pack --pack-destination "$WORK" > "$WORK/pack.log" 2>&1) \
  || { echo "FAIL  pnpm pack"; cat "$WORK/pack.log"; exit 1; }
TARBALL="$(find "$WORK" -maxdepth 1 -name '*.tgz' -print -quit)"
[[ -n "$TARBALL" ]] || { echo "FAIL  pnpm pack produced no tarball"; exit 1; }

# One consumer at a time: install, check, delete.
# Usage: consumer_check <label> <eslint spec> <pnpm packageManager> [pnpm-workspace.yaml line]
consumer_check() {
  local label="$1" eslint="$2" package_manager="$3" workspace="${4:-}" consumer="$WORK/consumer"
  rm -rf "$consumer"
  mkdir "$consumer"
  printf '{ "name": "consumer", "private": true, "type": "module", "packageManager": "%s" }\n' \
    "$package_manager" > "$consumer/package.json"
  if [[ -n "$workspace" ]]; then
    printf '%s\n' "$workspace" > "$consumer/pnpm-workspace.yaml"
  fi
  # The TypeScript specs are the ones the README Install section uses.
  if ! (cd "$consumer" && pnpm add -D --config.minimum-release-age="$RELEASE_AGE" \
    "$TARBALL" "eslint@$eslint" "prettier@$PRETTIER" \
    "typescript@$TYPESCRIPT" "@typescript/native@$NATIVE") > "$WORK/install.log" 2>&1; then
    echo "FAIL  $label: pnpm add of the packed tarball failed"
    tail -n 30 "$WORK/install.log"
    rm -rf "$consumer"
    return 1
  fi
  # Corepack or pnpm itself must have switched to the requested pnpm, or the
  # run proves nothing about that version.
  local used
  used="$(cd "$consumer" && pnpm --version)"
  if [[ "pnpm@$used" != "$package_manager" ]]; then
    echo "FAIL  $label: ran pnpm $used, not $package_manager"
    rm -rf "$consumer"
    return 1
  fi
  cp "$ROOT/scripts/test-package-consumer.mjs" "$consumer/check.mjs"
  local code=0
  (cd "$consumer" && node check.mjs) || code=$?
  rm -rf "$consumer"
  [[ "$code" -ne 0 ]] || echo "OK    $label (pnpm $used)"
  return "$code"
}

failed=0
consumer_check "ESLint 9" "$ESLINT9" "$PACKAGE_MANAGER" || failed=1
consumer_check "ESLint 10" "$ESLINT10" "$PACKAGE_MANAGER" || failed=1
consumer_check "ESLint 10 on $LATEST_PNPM" "$ESLINT10" "$LATEST_PNPM" "$README_SETUP" || failed=1

if [[ "$failed" -ne 0 ]]; then
  echo "FAIL  test-package.sh: the packed tarball failed in a consumer project"
  exit 1
fi
echo "OK    test-package.sh"
