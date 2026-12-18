// @ts-check
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import unicornPlugin from "eslint-plugin-unicorn";
import tseslint from "typescript-eslint";

import vllntPlugin from "../flat/vllnt-plugin.js";
import { flagsTurnedOff } from "../flat/vllnt-rules/foundation-tsconfig.js";
import { ESLint } from "./eslint.js";

// The `vllnt` rules and the unused-directive options, through real ESLint
// (9, or 10 with LINT_ESLINT=eslint10), on every language preset that turns
// them on.

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), "fixtures");
const LINT_DIR = join(FIXTURES, "lint");
const LOOSE_DIR = join(FIXTURES, "tsconfig-loose");
const LANGUAGE_PRESETS = [
  ["base", "base"],
  ["nodejs", "nodejs"],
  ["react", "react"],
  ["nextjs", "nextjs"],
  ["convex-node", "convexNode"],
];

/** @param {string} file @param {string} name @returns {Promise<import("eslint").Linter.Config[]>} */
async function preset(file, name) {
  return (await import(`../flat/${file}.js`))[name];
}

/**
 * @param {import("eslint").Linter.Config[]} config
 * @param {string} cwd
 * @param {string[]} patterns
 * @returns {Promise<Map<string, string[]>>} each file's messages as `rule: message`
 */
async function lint(config, cwd, patterns) {
  const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: config });
  const results = await eslint.lintFiles(patterns);
  return new Map(
    results.map(({ filePath, messages }) => [
      relative(cwd, filePath),
      messages.map(({ message, ruleId }) => `${ruleId ?? "eslint"}: ${message}`),
    ]),
  );
}

describe("vllnt/require-disable-reason: a disable comment names its rules and gives a reason", () => {
  for (const [file, name] of LANGUAGE_PRESETS) {
    it(`${name}: a reasoned disable passes; one without a reason or without rules fails`, async () => {
      const results = await lint(await preset(file, name), LINT_DIR, [
        "pass/lib/disable-with-reason.ts",
        "fail/lib/disable-without-reason.ts",
        "fail/lib/disable-every-rule.ts",
      ]);
      assert.deepEqual(results.get("pass/lib/disable-with-reason.ts"), []);
      assert.deepEqual(results.get("fail/lib/disable-without-reason.ts"), [
        "vllnt/require-disable-reason: `eslint-disable-next-line no-console` gives no reason (it needs at least one letter). Add one after ` -- `: `eslint-disable-next-line no-console -- <why this case is safe>`.",
      ]);
      assert.deepEqual(results.get("fail/lib/disable-every-rule.ts"), [
        "vllnt/require-disable-reason: `eslint-disable-next-line` turns off every rule. Name the rules and give a reason: `eslint-disable-next-line <rule> -- <why this case is safe>`.",
        "unicorn/no-abusive-eslint-disable: Specify the rules you want to disable.",
      ]);
    });
  }

  for (const [file, name] of LANGUAGE_PRESETS) {
    it(`${name}: no way around it: inline rule configs, disabling a vllnt rule, a reason without letters`, async () => {
      const results = await lint(await preset(file, name), LINT_DIR, [
        "fail/lib/inline-config-off.ts",
        "fail/lib/disable-guard.ts",
        "fail/lib/disable-reason-no-letter.ts",
        "fail/lib/disable-guard-quoted.ts",
        "fail/lib/disable-guard-single-quoted.ts",
        "fail/lib/inline-global.ts",
        "fail/lib/inline-exported.ts",
        "fail/lib/disable-empty-quoted.ts",
        "fail/lib/disable-next-line-empty-quoted.ts",
        "fail/lib/disable-line-comma.ts",
        "fail/lib/disable-proto.ts",
        "fail/lib/disable-next-line-proto.ts",
      ]);
      // `""`, `''` and `,` leave ESLint no rule name, which it reads as every rule.
      for (const [fixture, directive] of [
        ["disable-empty-quoted", "eslint-disable"],
        ["disable-next-line-empty-quoted", "eslint-disable-next-line"],
        ["disable-line-comma", "eslint-disable-line"],
      ]) {
        assert.deepEqual(results.get(`fail/lib/${fixture}.ts`), [
          `vllnt/require-disable-reason: \`${directive}\` turns off every rule. Name the rules and give a reason: \`${directive} <rule> -- <why this case is safe>\`.`,
        ]);
      }
      // ESLint strips quotes around rule names, so a quoted vllnt rule is still a vllnt rule.
      assert.deepEqual(results.get("fail/lib/disable-guard-quoted.ts"), [
        'vllnt/require-disable-reason: `eslint-disable "vllnt/require-disable-reason"` turns off a foundation guard. The `vllnt/*` rules cannot be disabled in code; fix the code, or change the preset if the rule is wrong.',
      ]);
      assert.deepEqual(results.get("fail/lib/disable-guard-single-quoted.ts"), [
        "vllnt/require-disable-reason: `eslint-disable 'vllnt/require-disable-reason'` turns off a foundation guard. The `vllnt/*` rules cannot be disabled in code; fix the code, or change the preset if the rule is wrong.",
      ]);
      // ESLint 9 reads a list of only `__proto__` as every rule (ESLint 10 reports an unknown
      // rule instead), so the guard reports it on both; ESLint 10 adds its own errors.
      for (const [fixture, directive] of [
        ["disable-proto", "eslint-disable"],
        ["disable-next-line-proto", "eslint-disable-next-line"],
      ]) {
        assert.ok(
          results
            .get(`fail/lib/${fixture}.ts`)
            ?.includes(
              `vllnt/require-disable-reason: \`${directive}\` turns off every rule. Name the rules and give a reason: \`${directive} <rule> -- <why this case is safe>\`.`,
            ),
          JSON.stringify(results.get(`fail/lib/${fixture}.ts`)),
        );
      }
      // `/* global Math: writable */` would let `Math = {}` pass no-global-assign.
      assert.deepEqual(results.get("fail/lib/inline-global.ts"), ["vllnt/require-disable-reason: Inline configs (`eslint`, `global`, `exported`) are not allowed: they change lint results for the whole file with no reason. Use `eslint-disable-next-line <rule> -- <why this case is safe>`, or change eslint.config."]);
      assert.deepEqual(results.get("fail/lib/inline-exported.ts"), ["vllnt/require-disable-reason: Inline configs (`eslint`, `global`, `exported`) are not allowed: they change lint results for the whole file with no reason. Use `eslint-disable-next-line <rule> -- <why this case is safe>`, or change eslint.config."]);
      // inline-config-off.ts turns no-debugger off with a reason; the debugger statement must not pass silently.
      assert.deepEqual(results.get("fail/lib/inline-config-off.ts"), [
        "vllnt/require-disable-reason: Inline configs (`eslint`, `global`, `exported`) are not allowed: they change lint results for the whole file with no reason. Use `eslint-disable-next-line <rule> -- <why this case is safe>`, or change eslint.config.",
      ]);
      // disable-guard.ts turns the guard off with a reason, then disables no-console with none.
      assert.deepEqual(results.get("fail/lib/disable-guard.ts"), [
        "vllnt/require-disable-reason: `eslint-disable vllnt/require-disable-reason` turns off a foundation guard. The `vllnt/*` rules cannot be disabled in code; fix the code, or change the preset if the rule is wrong.",
      ]);
      assert.deepEqual(results.get("fail/lib/disable-reason-no-letter.ts"), [
        "vllnt/require-disable-reason: `eslint-disable-next-line no-console` gives no reason (it needs at least one letter). Add one after ` -- `: `eslint-disable-next-line no-console -- <why this case is safe>`.",
      ]);
    });
  }

  it("a blanket /* eslint-disable */ does not hide its own report", async () => {
    /** @type {import("eslint").Linter.Config[]} */
    const config = [
      { files: ["**/*.ts"], languageOptions: { parser: tseslint.parser } },
      {
        // The comment disables nothing that reports, so ESLint would also flag it as unused.
        linterOptions: { reportUnusedDisableDirectives: "off" },
        plugins: { vllnt: vllntPlugin },
        rules: { "vllnt/require-disable-reason": "error" },
      },
    ];
    const eslint = new ESLint({ cwd: LINT_DIR, overrideConfigFile: true, overrideConfig: config });
    const [result] = await eslint.lintText("/* eslint-disable */\nexport const value = 1;\n", {
      filePath: join(LINT_DIR, "blanket.ts"),
    });
    assert.deepEqual(
      result?.messages.map(({ ruleId }) => ruleId),
      ["vllnt/require-disable-reason"],
    );
  });
});

describe("linterOptions: unused disable comments and inline configs are errors", () => {
  for (const [file, name] of LANGUAGE_PRESETS) {
    it(`${name}: an unused disable and a no-op inline config fail at error`, async () => {
      const eslint = new ESLint({ cwd: LINT_DIR, overrideConfigFile: true, overrideConfig: await preset(file, name) });
      const results = await eslint.lintFiles(["fail/lib/unused-disable.ts", "fail/lib/unused-inline-config.ts"]);
      const found = results.flatMap(({ filePath, messages }) =>
        messages.map(({ message, ruleId, severity }) => `${relative(LINT_DIR, filePath)}: ${ruleId}: ${severity}: ${message}`),
      );
      assert.deepEqual(found, [
        "fail/lib/unused-disable.ts: null: 2: Unused eslint-disable directive (no problems were reported from 'no-console').",
        "fail/lib/unused-inline-config.ts: vllnt/require-disable-reason: 2: Inline configs (`eslint`, `global`, `exported`) are not allowed: they change lint results for the whole file with no reason. Use `eslint-disable-next-line <rule> -- <why this case is safe>`, or change eslint.config.",
        "fail/lib/unused-inline-config.ts: null: 2: Unused inline config ('no-console' is already configured to 'error').",
      ]);
    });
  }
});

describe("vllnt/foundation-tsconfig: a tsconfig cannot turn off a @vllnt/typescript check", () => {
  for (const [file, name] of LANGUAGE_PRESETS) {
    it(`${name}: reports each flag that is off, once per program, on one file only`, async () => {
      const results = await lint(await preset(file, name), LOOSE_DIR, ["*.ts"]);
      const reported = [...results].filter(([, messages]) => messages.length > 0);
      // ESLint 10 does not lint files in a fixed order, so either file can be first.
      assert.equal(reported.length, 1, JSON.stringify([...results]));
      assert.deepEqual(reported[0]?.[1], [
        "vllnt/foundation-tsconfig: `exactOptionalPropertyTypes` is off in `tsconfig.json`, but @vllnt/typescript base turns it on. Extend @vllnt/typescript without turning it off, then fix what TypeScript reports.",
        "vllnt/foundation-tsconfig: `noUncheckedIndexedAccess` is off in `tsconfig.json`, but @vllnt/typescript base turns it on. Extend @vllnt/typescript without turning it off, then fix what TypeScript reports.",
      ]);
    });
  }

  it("passes a program with every flag on (the lint fixtures' tsconfig.json)", async () => {
    const results = await lint(await preset("nodejs", "nodejs"), LINT_DIR, ["pass/lib/clear-comment.ts"]);
    assert.deepEqual(results.get("pass/lib/clear-comment.ts"), []);
  });

  it("reports nothing without type information", async () => {
    /** @type {import("eslint").Linter.Config[]} */
    const config = [
      { files: ["**/*.ts"], languageOptions: { parser: tseslint.parser } },
      { plugins: { vllnt: vllntPlugin }, rules: { "vllnt/foundation-tsconfig": "error" } },
    ];
    const results = await lint(config, LOOSE_DIR, ["*.ts"]);
    assert.deepEqual([...results.values()].flat(), []);
  });

  it("reads TypeScript 6 defaults, the strict family and verbatimModuleSyntax", () => {
    const all = {
      exactOptionalPropertyTypes: true,
      isolatedModules: true,
      noFallthroughCasesInSwitch: true,
      noImplicitOverride: true,
      noImplicitReturns: true,
      noUncheckedIndexedAccess: true,
    };
    // `strict`, `noUncheckedSideEffectImports` and `forceConsistentCasingInFileNames` are on when unset.
    assert.deepEqual(flagsTurnedOff(all), []);
    assert.deepEqual(flagsTurnedOff({ ...all, isolatedModules: undefined, verbatimModuleSyntax: true }), []);
    assert.deepEqual(flagsTurnedOff({ ...all, strict: false }), ["strict"]);
    assert.deepEqual(flagsTurnedOff({ ...all, strictNullChecks: false, useUnknownInCatchVariables: false }), [
      "strictNullChecks",
      "useUnknownInCatchVariables",
    ]);
    assert.deepEqual(
      flagsTurnedOff({ ...all, forceConsistentCasingInFileNames: false, noUncheckedSideEffectImports: false }),
      ["forceConsistentCasingInFileNames", "noUncheckedSideEffectImports"],
    );
    assert.deepEqual(flagsTurnedOff({}), [
      "exactOptionalPropertyTypes",
      "isolatedModules",
      "noFallthroughCasesInSwitch",
      "noImplicitOverride",
      "noImplicitReturns",
      "noUncheckedIndexedAccess",
    ]);
  });
});

describe("vllnt/no-array-method-this-argument: only a real array method gets a `this` argument", () => {
  const THIS_ARGUMENT = (/** @type {string} */ method) =>
    `vllnt/no-array-method-this-argument: \`${method}\` passes a \`this\` argument to its callback. Pass the callback alone, and bind it first (\`callback.bind(value)\`) if it reads \`this\`.`;

  for (const [file, name] of LANGUAGE_PRESETS) {
    it(`${name}: data-first calls pass; an array, typed array or Array.from this argument fails`, async () => {
      const results = await lint(await preset(file, name), LINT_DIR, [
        "pass/lib/data-first.ts",
        "pass/lib/data-first-call.ts",
        "fail/lib/array-this-argument.ts",
      ]);
      assert.deepEqual(results.get("pass/lib/data-first.ts"), []);
      assert.deepEqual(results.get("pass/lib/data-first-call.ts"), []);
      assert.deepEqual(results.get("fail/lib/array-this-argument.ts"), [
        THIS_ARGUMENT(".map()"),
        THIS_ARGUMENT("Array.from()"),
        THIS_ARGUMENT(".map()"),
      ]);
    });
  }

  it("unicorn's syntax-only rule reports every data-first call, which is why the presets replace it", async () => {
    /** @type {import("eslint").Linter.Config[]} */
    const config = [
      {
        files: ["**/*.ts"],
        languageOptions: { parser: tseslint.parser },
        plugins: { unicorn: unicornPlugin },
        rules: { "unicorn/no-array-method-this-argument": "error" },
      },
    ];
    const results = await lint(config, LINT_DIR, [
      "pass/lib/data-first-call.ts",
    ]);
    assert.equal(results.get("pass/lib/data-first-call.ts")?.length, 3);
  });

  it("without type information it reports every two-argument call, as unicorn does", async () => {
    /** @type {import("eslint").Linter.Config[]} */
    const config = [
      {
        files: ["**/*.ts"],
        languageOptions: { parser: tseslint.parser },
        plugins: { vllnt: vllntPlugin },
        rules: { "vllnt/no-array-method-this-argument": "error" },
      },
    ];
    const results = await lint(config, LINT_DIR, [
      "pass/lib/data-first-call.ts",
      "fail/lib/array-this-argument.ts",
    ]);
    assert.deepEqual(results.get("pass/lib/data-first-call.ts"), [
      THIS_ARGUMENT(".map()"),
      THIS_ARGUMENT(".some()"),
      THIS_ARGUMENT(".forEach()"),
    ]);
    assert.equal(results.get("fail/lib/array-this-argument.ts")?.length, 3);
  });

  it("with types, an `any` receiver still fails, and the suggestion removes only the argument", async () => {
    /** @type {import("eslint").Linter.Config[]} */
    const config = [
      {
        files: ["**/*.ts"],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { projectService: true, tsconfigRootDir: LINT_DIR },
        },
        plugins: { vllnt: vllntPlugin },
        rules: { "vllnt/no-array-method-this-argument": "error" },
      },
    ];
    const eslint = new ESLint({
      cwd: LINT_DIR,
      overrideConfig: config,
      overrideConfigFile: true,
    });
    const [result] = await eslint.lintFiles(["fail/lib/any-this-argument.ts"]);
    assert.deepEqual(
      result?.messages.map(({ message, suggestions }) => [
        message,
        suggestions?.map(({ desc, fix }) => [desc, fix]),
      ]),
      [
        [
          THIS_ARGUMENT(".map()").replace(
            "vllnt/no-array-method-this-argument: ",
            "",
          ),
          [["Remove the `this` argument.", { range: [157, 164], text: "" }]],
        ],
      ],
    );
  });

  /**
   * Lints `code` without type information, with one plugin's rule.
   * @param {"unicorn" | "vllnt"} plugin
   * @param {string} code
   */
  async function lintUntyped(plugin, code) {
    const eslint = new ESLint({
      cwd: LINT_DIR,
      overrideConfig: [
        {
          files: ["**/*.ts"],
          languageOptions: { parser: tseslint.parser },
          plugins:
            plugin === "vllnt"
              ? { vllnt: vllntPlugin }
              : { unicorn: unicornPlugin },
          rules: { [`${plugin}/no-array-method-this-argument`]: "error" },
        },
      ],
      overrideConfigFile: true,
    });
    const [result] = await eslint.lintText(code, { filePath: "untyped.ts" });
    return result?.messages ?? [];
  }

  /** @param {string} code The code after applying the first suggestion. */
  async function suggested(code) {
    const [message] = await lintUntyped("vllnt", code);
    const fix = message?.suggestions?.[0]?.fix;
    assert.ok(fix, `no suggestion for ${code}`);
    return code.slice(0, fix.range[0]) + fix.text + code.slice(fix.range[1]);
  }

  it("the suggestion removes the argument with its parentheses and keeps comments before the comma", async () => {
    assert.equal(
      await suggested("[1].map(((x) => x), {});"),
      "[1].map(((x) => x));",
    );
    assert.equal(
      await suggested("[1].map((x) => x, ({}));"),
      "[1].map((x) => x);",
    );
    assert.equal(
      await suggested("[1].map((x) => x, (({})));"),
      "[1].map((x) => x);",
    );
    assert.equal(
      await suggested("Array.from([1, 2], (fn), scale);"),
      "Array.from([1, 2], (fn));",
    );
    assert.equal(
      await suggested("[1].map((x) => x /* keep */, {});"),
      "[1].map((x) => x /* keep */);",
    );
  });

  it("never fixes code: it only suggests", () => {
    const rule = vllntPlugin.rules["no-array-method-this-argument"];
    assert.equal(rule.meta?.fixable, undefined);
    assert.equal(rule.meta?.hasSuggestions, true);
  });

  it("without type information it reports exactly what unicorn reports", async () => {
    for (const [code, count] of /** @type {const} */ ([
      ["items.map(callback, context);", 1],
      ["Array.from(items, callback, context);", 1],
      ["items.map(...rest, context);", 0],
      ["items.map(callback, ...rest);", 0],
      ["Array.from(...rest, callback, context);", 0],
      ["_.map(items, callback);", 0],
      ["lodash.forEach(items, callback);", 0],
      ["React.Children.map(children, callback);", 0],
      ["Children.forEach(children, callback);", 0],
      ["$.map(items, callback);", 0],
      ["R.filter(predicate, items);", 0],
      ["Vue.filter(name, callback);", 0],
      ["Array?.from(items, callback, context);", 0],
    ])) {
      assert.equal(
        (await lintUntyped("vllnt", code)).length,
        count,
        `vllnt: ${code}`,
      );
      assert.equal(
        (await lintUntyped("unicorn", code)).length,
        count,
        `unicorn: ${code}`,
      );
    }
  });

  it("with types, a spread argument passes and an `any` method fails", async () => {
    /** @type {import("eslint").Linter.Config[]} */
    const config = [
      {
        files: ["**/*.ts"],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { projectService: true, tsconfigRootDir: LINT_DIR },
        },
        plugins: { vllnt: vllntPlugin },
        rules: { "vllnt/no-array-method-this-argument": "error" },
      },
    ];
    const results = await lint(config, LINT_DIR, [
      "pass/lib/spread-arguments.ts",
      "fail/lib/any-member-this-argument.ts",
    ]);
    assert.deepEqual(results.get("pass/lib/spread-arguments.ts"), []);
    assert.deepEqual(results.get("fail/lib/any-member-this-argument.ts"), [
      THIS_ARGUMENT(".map()"),
    ]);
  });

  for (const [file, name] of LANGUAGE_PRESETS) {
    it(`${name}: a disable comment cannot turn it off, like every vllnt rule`, async () => {
      const results = await lint(await preset(file, name), LINT_DIR, [
        "fail/lib/disable-this-argument.ts",
      ]);
      assert.deepEqual(results.get("fail/lib/disable-this-argument.ts"), [
        "vllnt/require-disable-reason: `eslint-disable-next-line vllnt/no-array-method-this-argument` turns off a foundation guard. The `vllnt/*` rules cannot be disabled in code; fix the code, or change the preset if the rule is wrong.",
      ]);
    });
  }

  for (const [file, name] of LANGUAGE_PRESETS) {
    it(`${name}: turns unicorn/no-array-method-this-argument off`, async () => {
      const eslint = new ESLint({
        cwd: LINT_DIR,
        overrideConfig: await preset(file, name),
        overrideConfigFile: true,
      });
      const config = await eslint.calculateConfigForFile(
        join(LINT_DIR, "pass/lib/data-first-call.ts"),
      );
      assert.equal(
        config.rules["unicorn/no-array-method-this-argument"],
        undefined,
      );
      assert.deepEqual(
        config.rules["vllnt/no-array-method-this-argument"],
        [2],
      );
    });
  }
});
