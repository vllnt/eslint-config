// @ts-check
import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import reactPlugin from "eslint-plugin-react";

import { ESLint } from "./eslint.js";

// These tests run real ESLint over the files in tests/fixtures/lint. Each new
// behaviour has a fixture that must lint clean and a near-miss that differs in
// one respect and must still fail with exactly the expected rule.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LINT_DIR = join(ROOT, "tests", "fixtures", "lint");

const NAMING = "@typescript-eslint/naming-convention";
const RESTRICTED = "no-restricted-syntax";
const LOOPS = "functional/no-loop-statements";
const MAX_LINES = "max-lines-per-function";

/** @typedef {Map<string, import("eslint").Linter.LintMessage[]>} Results */

/** @param {...string} names */
async function compose(...names) {
  const parts = [];
  for (const name of names) {
    const file = name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    parts.push(...(await import(`../flat/${file}.js`))[name]);
  }
  return parts;
}

/**
 * The first js block under a README heading, as the config array it exports.
 * Package imports point at this checkout's files, through package.json exports.
 *
 * @param {string} heading
 * @returns {Promise<import("eslint").Linter.Config[]>}
 */
async function readmeExample(heading) {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  const start = readme.indexOf(`\n### ${heading}\n`);
  assert.ok(start !== -1, `README has no "${heading}" section`);
  const block = /```js\n([\s\S]*?)```/.exec(readme.slice(start));
  assert.ok(block, `README "${heading}" has no js example`);
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const code = block[1].replaceAll(
    /from "(@vllnt\/eslint-config(?:\/[\w-]+)?)"/g,
    (_, /** @type {string} */ spec) =>
      `from "${pathToFileURL(join(ROOT, pkg.exports[`.${spec.slice(pkg.name.length)}`])).href}"`,
  );
  return (await import(`data:text/javascript,${encodeURIComponent(code)}`)).default;
}

/**
 * Lints from `dir` (relative to tests/fixtures/lint), as `eslint` run in that
 * directory would; result keys stay relative to tests/fixtures/lint.
 *
 * @param {import("eslint").Linter.Config[]} config
 * @param {string[]} patterns
 * @param {string} [dir]
 */
async function lintWith(config, patterns, dir = ".") {
  const eslint = new ESLint({
    cwd: join(LINT_DIR, dir),
    overrideConfigFile: true,
    overrideConfig: config,
  });
  const results = await eslint.lintFiles(patterns);
  return new Map(
    results.map((r) => [relative(LINT_DIR, r.filePath), r.messages]),
  );
}

/** @param {string[]} names @param {string[]} patterns */
async function lintFixtures(names, patterns) {
  return lintWith(await compose(...names), patterns);
}

/** @param {import("eslint").Linter.LintMessage} message */
const describeMessage = ({ message, ruleId }) => `${ruleId}: ${message}`;

/** @param {Results} results @param {string} file */
function messagesFor(results, file) {
  const messages = results.get(file);
  assert.ok(messages, `${file} was not linted`);
  return messages;
}

/** @param {Results} results @param {string} file */
function assertClean(results, file) {
  assert.deepEqual(
    messagesFor(results, file).map(describeMessage),
    [],
    `${file} should lint clean`,
  );
}

/** @param {Results} results @param {string} file @param {string[]} expected */
function assertMessages(results, file, expected) {
  assert.deepEqual(messagesFor(results, file).map(describeMessage), expected);
}

/** @param {Results} results @param {string} file @param {string[]} expected */
function assertRules(results, file, expected) {
  const messages = messagesFor(results, file);
  assert.deepEqual(
    [...new Set(messages.map(({ ruleId }) => ruleId ?? "fatal"))].sort(),
    [...expected].sort(),
    `${file}: ${messages.map(describeMessage).join("; ")}`,
  );
}

describe(`ESLint ${ESLint.version}: plugins written for older ESLint APIs run`, () => {
  // ESLint 10 removed `context.getSourceCode()` and `context.getFilename()`,
  // which write-good-comments and eslint-plugin-react still call (#42).
  it("nodejs: write-good-comments passes a clear comment and reports a weak one", async () => {
    const results = await lintFixtures(
      ["nodejs"],
      ["pass/lib/clear-comment.ts", "fail/lib/weak-comment.ts"],
    );
    assertClean(results, "pass/lib/clear-comment.ts");
    assertRules(results, "fail/lib/weak-comment.ts", [
      "write-good-comments/write-good-comments",
    ]);
  });

  it("react: eslint-plugin-react passes a clean .tsx file and reports a near-miss", async () => {
    const results = await lintFixtures(
      ["react"],
      ["pass/app/og/route.tsx", "fail/lib/untyped-button.tsx"],
    );
    assertClean(results, "pass/app/og/route.tsx");
    assertRules(results, "fail/lib/untyped-button.tsx", ["react/button-has-type"]);
  });

  it("react: a project can register its own eslint-plugin-react next to the preset", async () => {
    const eslint = new ESLint({
      cwd: LINT_DIR,
      overrideConfigFile: true,
      overrideConfig: [
        ...(await compose("react")),
        { plugins: { react: reactPlugin }, rules: { "react/jsx-key": "error" } },
      ],
    });
    const [result] = await eslint.lintFiles(["pass/app/og/route.tsx"]);
    assert.deepEqual(result.messages.map(describeMessage), []);
  });
});

describe("react and nextjs: .jsx components are linted like .tsx ones", () => {
  // Before 2.3.0 no config object matched `*.jsx`, so ESLint skipped those files.
  for (const preset of ["react", "nextjs"]) {
    it(`${preset}: a clean component passes and a conditional hook fails rules-of-hooks`, async () => {
      const results = await lintFixtures(
        [preset],
        ["pass/lib/widget.jsx", "fail/lib/conditional-hook.jsx"],
      );
      assertClean(results, "pass/lib/widget.jsx");
      assertRules(results, "fail/lib/conditional-hook.jsx", ["react-hooks/rules-of-hooks"]);
    });
  }

  it("nodejs still lints no .jsx file", async () => {
    const eslint = new ESLint({ cwd: LINT_DIR, overrideConfigFile: true, overrideConfig: await compose("nodejs") });
    assert.equal(await eslint.isPathIgnored("pass/lib/widget.jsx"), true);
  });
});

describe("nextjs: route handlers accept Next.js conventions narrowly", () => {
  /** @type {Results} */
  let results;
  before(async () => {
    results = await lintFixtures(
      ["nextjs"],
      [
        "pass/app/**/*.{ts,tsx}",
        "fail/app/**/route.{ts,tsx}",
        "fail/app/not-a-route/*.ts",
      ],
    );
  });

  it("app/api route: every HTTP method, config exports, generateStaticParams, quoted headers", () => {
    assertClean(results, "pass/app/api/items/route.ts");
  });

  it("route outside app/api: GET and quoted header keys", () => {
    assertClean(results, "pass/app/robots.txt/route.ts");
  });

  it("route.tsx keeps the .tsx naming rule: a PascalCase JSX helper and GET pass", () => {
    assertClean(results, "pass/app/og/route.tsx");
  });

  it("route.tsx still rejects a snake_case function", () => {
    assertRules(results, "fail/app/og-snake/route.tsx", [NAMING]);
  });

  it("rejects an uppercase export that is not an HTTP method (FETCH)", () => {
    assertRules(results, "fail/app/fetch-export/route.ts", [NAMING]);
  });

  it("rejects a method name in the wrong case (Get)", () => {
    assertRules(results, "fail/app/get-pascal/route.ts", [NAMING]);
  });

  it("accepts the method name only when it is exported", () => {
    assertRules(results, "fail/app/internal-get/route.ts", [NAMING]);
  });

  it("accepts the method name only in a route file", () => {
    assertRules(results, "fail/app/not-a-route/handlers.ts", [NAMING]);
  });

  it("app/api route: FETCH fails the export allowlist", () => {
    assertRules(results, "fail/app/api/fetch-export/route.ts", [RESTRICTED]);
  });

  it("app/api route: the naming convention stays off, as before", () => {
    assertClean(results, "pass/app/api/free-names/route.ts");
  });

  it("route outside app/api: the same names fail the naming convention", () => {
    assertRules(results, "fail/app/free-names/route.ts", [NAMING]);
  });

  it("app/api route: a lowercase get export fails the export allowlist", () => {
    assertRules(results, "fail/app/api/lowercase-get/route.ts", [RESTRICTED]);
  });

  it("keeps functional/no-loop-statements on for route handlers", () => {
    assertRules(results, "fail/app/loops/route.ts", [LOOPS]);
  });

  it("app/api route: an exported arrow GET passes the export allowlist", () => {
    assertClean(results, "pass/app/api/arrow-get/route.ts");
  });

  it("app/api route: an exported arrow helper fails the export allowlist", () => {
    assertMessages(results, "fail/app/api/arrow-helper/route.ts", [
      `${RESTRICTED}: Only the HTTP method handlers (GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS) and generateStaticParams may be exported as functions from route.ts`,
    ]);
  });
});

describe("nextjs: the method-name exemption covers the right route files", () => {
  const exempted = (/** @type {any[]} */ rule) =>
    rule.some((option) => option?.filter?.regex?.includes("GET"));
  /** @type {(file: string) => Promise<any>} */
  let ruleFor;
  before(async () => {
    const eslint = new ESLint({
      cwd: LINT_DIR,
      overrideConfigFile: true,
      overrideConfig: await compose("nextjs"),
    });
    ruleFor = async (file) =>
      (await eslint.calculateConfigForFile(join(LINT_DIR, file))).rules[NAMING];
  });

  for (const file of [
    "app/a/route.js",
    "app/a/route.jsx",
    "app/a/route.ts",
    "app/a/nested/route.ts",
  ]) {
    it(`${file} gets the exemption`, async () => {
      assert.ok(exempted(await ruleFor(file)));
    });
  }

  it("route.tsx keeps the rule of every other .tsx file, which already accepts GET", async () => {
    const rule = await ruleFor("app/a/route.tsx");
    assert.ok(!exempted(rule));
    assert.deepEqual(rule, await ruleFor("app/a/page.tsx"));
  });

  it("a non-route file gets no exemption", async () => {
    assert.ok(!exempted(await ruleFor("app/a/handlers.ts")));
  });
});

describe("base: keys that require quotes are accepted, other keys are not", () => {
  for (const preset of ["base", "nextjs"]) {
    it(`${preset}: content-type, x-default and @type pass; user_id fails`, async () => {
      const results = await lintFixtures(
        [preset],
        ["pass/lib/*.ts", "fail/lib/*.ts"],
      );
      assertClean(results, "pass/lib/quoted-keys.ts");
      assertRules(results, "fail/lib/snake-key.ts", [NAMING]);
    });
  }
});

describe("base: no enum and no `| undefined` unions on required properties", () => {
  /** @type {Results} */
  let results;
  before(async () => {
    results = await lintFixtures(
      ["base"],
      [
        "pass/lib/optional-property.ts",
        "pass/lib/optional-undefined.ts",
        "pass/lib/nested-optional-undefined.ts",
        "fail/lib/enum-color.ts",
        "fail/lib/required-undefined.ts",
        "fail/lib/nested-required-undefined.ts",
      ],
    );
  });

  it("an optional property without `| undefined` passes", () => {
    assertClean(results, "pass/lib/optional-property.ts");
  });

  it("an enum fails with Prefer union type", () => {
    assertMessages(results, "fail/lib/enum-color.ts", [
      `${RESTRICTED}: Prefer union type`,
    ]);
  });

  // exactOptionalPropertyTypes (on in @vllnt/typescript) needs this spelling to
  // accept an explicit undefined (#35).
  it("an optional property with `| undefined` passes", () => {
    assertClean(results, "pass/lib/optional-undefined.ts");
  });

  it("an optional property with `| undefined` inside a required property's type passes", () => {
    assertClean(results, "pass/lib/nested-optional-undefined.ts");
  });

  it("a required property with `| undefined` fails", () => {
    assertMessages(results, "fail/lib/required-undefined.ts", [
      `${RESTRICTED}: Use optional properties instead of unions with \`undefined\` (e.g. \`email?: string\`).`,
    ]);
  });

  it("a required property with `| undefined` inside an optional property's type fails", () => {
    assertMessages(results, "fail/lib/nested-required-undefined.ts", [
      `${RESTRICTED}: Use optional properties instead of unions with \`undefined\` (e.g. \`email?: string\`).`,
    ]);
  });
});

describe("README Change a rule: the appended object raises the function length limit", () => {
  it("a 40-line function passes with max 50 and fails under nodejs alone", async () => {
    const file = "pass/lib/forty-line-function.ts";
    assertClean(await lintWith(await readmeExample("Change a rule"), [file]), file);
    assertRules(await lintFixtures(["nodejs"], [file]), file, [MAX_LINES]);
  });

  it("a function over 50 lines still fails with max 50", async () => {
    const file = "fail/lib/fifty-line-function.ts";
    const results = await lintWith(await readmeExample("Change a rule"), [file]);
    assertRules(results, file, [MAX_LINES]);
  });
});

describe("convex: the preset through real ESLint, after base", () => {
  // Linted from pass/ and fail/, so `convex/` is a top-level folder as in an app.
  /** @type {Results} */
  let pass;
  /** @type {Results} */
  let fail;
  before(async () => {
    const config = await compose("base", "convex");
    pass = await lintWith(config, ["convex/**/*.ts"], "pass");
    fail = await lintWith(config, ["convex/**/*.ts"], "fail");
  });

  it("a query with args and returns validators in queries.ts passes", () => {
    assertClean(pass, "pass/convex/queries.ts");
  });

  it("the same query in helpers.ts fails the convex-rules file rules", () => {
    assertRules(fail, "fail/convex/helpers.ts", [
      "convex-rules/namespace-separation",
      "convex-rules/standard-filenames",
    ]);
  });

  it("a query without an args validator fails @convex-dev/require-args-validator", () => {
    assertRules(fail, "fail/convex/queries.ts", ["@convex-dev/require-args-validator"]);
  });

  it("convex/_generated/** and *.test.ts are excluded from the Convex rules", () => {
    assertClean(pass, "pass/convex/_generated/api.ts");
    assertClean(pass, "pass/convex/math.test.ts");
  });

  it("the same code elsewhere in convex/ fails explicit-module-boundary-types", () => {
    assertRules(fail, "fail/convex/math.ts", [
      "@typescript-eslint/explicit-module-boundary-types",
    ]);
  });

  it("a local component's convex.config.ts, a name Convex requires, passes snake-case-filenames", () => {
    assertClean(pass, "pass/convex/components/counter/convex.config.ts");
  });

  it("another dotted name in a component folder fails it, with a snake_case suggestion", () => {
    assertMessages(fail, "fail/convex/components/counter/user.helpers.ts", [
      'convex-rules/snake-case-filenames: File "user.helpers.ts" must use snake_case naming in convex/. Rename to "user_helpers.ts".',
    ]);
  });
});

describe("convexNode and README Lint a Convex backend: no local adjustments needed", () => {
  const NODE_ACTIONS = ["pass/convex/node_actions.ts", "pass/src/component/node_actions.ts"];
  // Task fd-1: a component's convex.config.ts, schema.ts and validators.ts, names
  // Convex requires, lint clean with no rule turned off.
  const COMPONENT = [
    "pass/src/component/convex.config.ts",
    "pass/src/component/schema.ts",
    "pass/src/component/validators.ts",
  ];
  /** @type {Results} */
  let pass;
  before(async () => {
    pass = await lintWith(
      await readmeExample("Lint a Convex backend"),
      ["convex/**/*.ts", "src/component/**/*.ts"],
      "pass",
    );
  });

  it("node_actions.ts with handler (ctx, args) passes in convex/ and src/component/", () => {
    for (const file of NODE_ACTIONS) assertClean(pass, file);
  });

  it("a component's convex.config.ts, schema.ts and validators.ts pass", () => {
    for (const file of COMPONENT) assertClean(pass, file);
  });

  it("_generated/ is ignored in convex/ and src/component/", () => {
    assert.ok(!pass.has("pass/convex/_generated/api.ts"), "convex/_generated/ should be ignored");
    assert.ok(!pass.has("pass/src/component/_generated/api.ts"), "src/component/_generated/ should be ignored");
  });

  it("near-miss: a query in a component's validators.ts fails the convex-rules file rules", async () => {
    const results = await lintWith(await compose("convexNode"), ["src/component/**/*.ts"], "fail");
    assertRules(results, "fail/src/component/validators.ts", [
      "convex-rules/namespace-separation",
      "convex-rules/standard-filenames",
    ]);
  });

  it("control: nodejs and convex alone fail node_actions.ts on the file name and on args", async () => {
    const results = await lintWith(
      await compose("nodejs", "convex"),
      ["convex/**/*.ts", "src/component/**/*.ts"],
      "pass",
    );
    for (const file of NODE_ACTIONS) {
      assertRules(results, file, ["unicorn/filename-case", "unicorn/prevent-abbreviations"]);
    }
  });
});

describe("convexNode: Convex API names, null and sequential awaits", () => {
  // Linted from convex-node/, a component package with convex/, src/component/,
  // src/client/, src/react/ and a plain src/lib/.
  /** @type {Results} */
  let results;
  before(async () => {
    results = await lintWith(await compose("convexNode"), ["**/*.ts", "**/*.tsx"], "convex-node");
  });

  it("null, for...of with await, Doc, paginationOpts and numItems pass where Convex needs them", () => {
    for (const file of [
      "convex-node/convex/mutations.ts",
      "convex-node/src/component/queries.ts",
      "convex-node/src/client/index.ts",
      "convex-node/src/react/counter-view.tsx",
      "convex-node/src/lib/sequence.test.ts",
    ]) {
      assertClean(results, file);
    }
  });

  it("every _generated/ folder is ignored, src/client/_generated/ included", () => {
    assert.ok(!results.has("convex-node/src/client/_generated/_ignore.ts"));
  });

  it("near-miss: null in src/client/ still fails unicorn/no-null", () => {
    assertRules(results, "convex-node/src/client/missing.ts", ["unicorn/no-null"]);
  });

  it("near-miss: Doc outside the Convex API folders still fails prevent-abbreviations", () => {
    assertRules(results, "convex-node/src/lib/types.ts", ["unicorn/prevent-abbreviations"]);
  });

  it("near-miss: for...of in a plain source file still fails functional/no-loop-statements", () => {
    assertRules(results, "convex-node/src/lib/sequence.ts", [LOOPS]);
  });

  it("near-miss: a while loop in a Convex function fails with the for...of hint", () => {
    assertMessages(results, "convex-node/convex/internal_mutations.ts", [
      `${RESTRICTED}: Unexpected loop. Use map or reduce, or for...of when each step must await the one before.`,
    ]);
  });
});

describe("language presets: numbers in templates, API comments, test globs, string spread", () => {
  const PASS = ["pass/lib/api-comment.ts", "pass/lib/characters.ts", "pass/lib/number-template.ts"];
  // `base` has no file-specific overrides, so it keeps the function length limit in tests.
  const TESTS = ["pass/lib/forty-line.test.mts", "pass/lib/forty-line.test.tsx"];
  const FAIL = ["fail/lib/nullish-template.ts", "fail/lib/spread-string.ts", "fail/lib/weak-comment.ts"];
  for (const preset of ["base", "nodejs", "react", "nextjs", "convexNode"]) {
    it(`${preset}: the clean files pass and each near-miss fails on one rule`, async () => {
      const results = await lintFixtures([preset], [...PASS, ...TESTS, ...FAIL]);
      for (const file of PASS) assertClean(results, file);
      for (const file of TESTS) {
        if (preset === "base") assertRules(results, file, [MAX_LINES]);
        else assertClean(results, file);
      }
      assertRules(results, "fail/lib/nullish-template.ts", ["@typescript-eslint/restrict-template-expressions"]);
      assertRules(results, "fail/lib/spread-string.ts", ["@typescript-eslint/no-misused-spread"]);
      assertRules(results, "fail/lib/weak-comment.ts", ["write-good-comments/write-good-comments"]);
    });
  }
});

describe("nodejs and convexNode: PascalCase component functions in .tsx", () => {
  for (const preset of ["nodejs", "convexNode"]) {
    it(`${preset}: a component passes in .tsx; the same in .ts and a snake_case variable in .tsx fail`, async () => {
      const results = await lintFixtures(
        [preset],
        ["pass/lib/counter-view.tsx", "fail/lib/counter-view.ts", "fail/lib/snake-view.tsx"],
      );
      assertClean(results, "pass/lib/counter-view.tsx");
      assertRules(results, "fail/lib/counter-view.ts", [NAMING]);
      assertRules(results, "fail/lib/snake-view.tsx", [NAMING]);
    });
  }
});

describe("README Enforce architecture boundaries: feature to feature fails, feature to shared passes", () => {
  it("cart importing shared/money passes", async () => {
    const results = await lintWith(
      await readmeExample("Enforce architecture boundaries"),
      ["src/**/*.ts"],
      "pass",
    );
    assertClean(results, "pass/src/features/cart/index.ts");
    assertClean(results, "pass/src/shared/money/index.ts");
  });

  it("cart importing another feature fails boundaries/element-types", async () => {
    const results = await lintWith(
      await readmeExample("Enforce architecture boundaries"),
      ["src/**/*.ts"],
      "fail",
    );
    assertMessages(results, "fail/src/features/cart/index.ts", [
      "boundaries/element-types: No rule allowing this dependency was found. File is of type 'feature'. Dependency is of type 'feature'",
    ]);
    assertClean(results, "fail/src/features/billing/index.ts");
  });
});

describe("playwright: relaxes only what Playwright idioms need", () => {
  const E2E_PASS = [
    "pass/tests/e2e/viewports.spec.ts",
    "pass/tests/e2e/auth.setup.ts",
    "pass/e2e/smoke.spec.ts",
    "pass/playwright.config.ts",
    "pass/mts/playwright.config.mts",
  ];
  const PATTERNS = [
    "pass/tests/**/*.ts",
    "pass/e2e/*.ts",
    "pass/*.ts",
    "pass/mts/*.mts",
    "fail/tests/**/*.ts",
    "fail/app/helpers/*.ts",
  ];
  /** @type {Results} */
  let withNextjs;
  /** @type {Results} */
  let withBase;
  /** @type {Results} */
  let control;
  before(async () => {
    withNextjs = await lintFixtures(["nextjs", "playwright"], PATTERNS);
    withBase = await lintFixtures(["base", "playwright"], PATTERNS);
    control = await lintFixtures(["nextjs"], PATTERNS);
  });

  for (const file of E2E_PASS) {
    it(`${file} lints clean after nextjs`, () => {
      assertClean(withNextjs, file);
    });
    it(`${file} lints clean after base`, () => {
      assertClean(withBase, file);
    });
  }

  it("control: without the preset the same files fail on exactly the relaxed rules", () => {
    assertRules(control, "pass/tests/e2e/viewports.spec.ts", [LOOPS, NAMING]);
    assertRules(control, "pass/tests/e2e/auth.setup.ts", [MAX_LINES]);
    assertRules(control, "pass/e2e/smoke.spec.ts", [LOOPS]);
    assertRules(control, "pass/playwright.config.ts", [LOOPS]);
    assertRules(control, "pass/mts/playwright.config.mts", [LOOPS]);
  });

  it("still errors on a loop in a non-test file under app/", () => {
    assertRules(withNextjs, "fail/app/helpers/loop.ts", [LOOPS]);
  });

  it("still errors on a loop in an e2e helper that is not a spec or setup file", () => {
    assertRules(withNextjs, "fail/tests/e2e/helper.ts", [LOOPS]);
  });

  it("still errors on a long function in an e2e helper", () => {
    assertRules(withNextjs, "fail/tests/e2e/long-helper.ts", [MAX_LINES]);
  });

  it("does not relax write-good-comments", () => {
    assertRules(withNextjs, "fail/tests/e2e/comment.spec.ts", [
      "write-good-comments/write-good-comments",
    ]);
  });

  it("does not relax unicorn/prevent-abbreviations", () => {
    assertRules(withNextjs, "fail/tests/e2e/abbreviation.spec.ts", [
      "unicorn/prevent-abbreviations",
    ]);
  });

  it("still checks variable names (only object keys are relaxed)", () => {
    assertRules(withNextjs, "fail/tests/e2e/snake-variable.spec.ts", [NAMING]);
  });
});

describe("ignores: build output is ignored, same-named source folders are not", () => {
  /** @param {string[]} names @param {string[]} paths */
  async function ignoredPaths(names, paths) {
    const eslint = new ESLint({
      cwd: LINT_DIR,
      overrideConfigFile: true,
      overrideConfig: await compose(...names),
    });
    const flags = await Promise.all(
      paths.map((path) => eslint.isPathIgnored(join(LINT_DIR, path))),
    );
    return Object.fromEntries(paths.map((path, index) => [path, flags[index]]));
  }

  it("nextjs ignores Next.js output and generated files at any depth", async () => {
    const paths = [
      ".next/server/app.js",
      "apps/web/.next/server/app.js",
      "next-env.d.ts",
      "apps/web/next-env.d.ts",
      "build/server.js",
      "out/index.js",
    ];
    assert.deepEqual(
      await ignoredPaths(["nextjs"], paths),
      Object.fromEntries(paths.map((path) => [path, true])),
    );
  });

  it("nextjs keeps linting source folders named build or out", async () => {
    const paths = ["src/build/index.ts", "src/out/index.ts", "app/page.tsx"];
    assert.deepEqual(
      await ignoredPaths(["nextjs"], paths),
      Object.fromEntries(paths.map((path) => [path, false])),
    );
  });

  it("ignores export covers shared tool output (composed after base)", async () => {
    const paths = [
      "coverage/lcov.js",
      "packages/a/coverage/lcov.js",
      "playwright-report/index.js",
      "test-results/a.js",
      ".turbo/cache.js",
      ".worktrees/branch/src/a.ts",
      "dist/index.js",
      "build/index.js",
    ];
    assert.deepEqual(
      await ignoredPaths(["base", "ignores"], paths),
      Object.fromEntries(paths.map((path) => [path, true])),
    );
  });

  it("ignores export keeps linting source folders named dist or build", async () => {
    const paths = ["src/dist/index.ts", "src/build/index.ts", "src/index.ts"];
    assert.deepEqual(
      await ignoredPaths(["base", "ignores"], paths),
      Object.fromEntries(paths.map((path) => [path, false])),
    );
  });
});
