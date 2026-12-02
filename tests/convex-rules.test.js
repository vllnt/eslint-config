// @ts-check
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { Linter, RuleTester } from "./eslint.js";

import plugin from "../flat/convex-plugin.js";

// Report each RuleTester case as its own node:test test instead of stopping at
// the first failing case.
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester();
const rules = plugin.rules;
const at = (/** @type {string} */ file) => `/app/convex/${file}`;

const query = (/** @type {string} */ body) => `export const a = query({ ${body} });`;

tester.run("standard-filenames", rules["standard-filenames"], {
  valid: [
    { code: query("returns: 1"), filename: at("queries.ts") },
    // Windows-style separators must behave like POSIX ones.
    { code: query("returns: 1"), filename: "C:\\app\\convex\\queries.ts" },
    { code: "export const a = 1;", filename: at("helpers.ts") },
    { code: "export function a() {}", filename: at("helpers.ts") },
    {
      code: "export const a = internalAction({});",
      filename: at("node_actions.ts"),
    },
  ],
  invalid: [
    {
      code: query("returns: 1"),
      filename: at("helpers.ts"),
      errors: [{ messageId: "wrongFilename" }],
    },
  ],
});

tester.run("namespace-separation", rules["namespace-separation"], {
  valid: [
    { code: query("returns: 1"), filename: at("queries.ts") },
    {
      code: "export const a = internalMutation({});",
      filename: at("internal_mutations.ts"),
    },
    { code: "export const a = action({});", filename: at("actions.ts") },
    {
      code: "export const a = internalAction({});",
      filename: at("node_actions.ts"),
    },
    { code: "export const a = other({});", filename: at("misc.ts") },
    { code: "export function a() {}", filename: at("misc.ts") },
  ],
  invalid: [
    {
      code: "export const a = mutation({});",
      filename: at("queries.ts"),
      errors: [{ messageId: "wrongNamespace" }],
    },
    {
      code: "export const a = internalAction({});",
      filename: at("mutations.ts"),
      errors: [{ messageId: "wrongNamespace" }],
    },
    {
      code: "export const a = mutation({});",
      filename: at("node_actions.ts"),
      errors: [{ messageId: "wrongNamespace" }],
    },
  ],
});

tester.run("snake-case-filenames", rules["snake-case-filenames"], {
  valid: [
    { code: "1;", filename: at("snake_case.ts") },
    { code: "1;", filename: "/app/src/Some-File.ts" },
    { code: "1;", filename: at("_generated/Bad-Name.ts") },
    { code: "1;", filename: at("styles.css") },
    { code: "1;", filename: at("PascalCase.ts") },
    // A declaration file is named by what comes before `.d.ts`.
    { code: "1;", filename: at("types.d.ts") },
  ],
  invalid: [
    {
      code: "1;",
      filename: at("kebab-case.ts"),
      errors: [{ messageId: "notSnakeCase" }],
    },
    {
      code: "1;",
      filename: at("myTypes.d.ts"),
      errors: [
        {
          message:
            'File "myTypes.d.ts" must use snake_case naming in convex/. Rename to "my_types.d.ts".',
        },
      ],
    },
    {
      code: "1;",
      filename: at("myFile.ts"),
      errors: [
        {
          message:
            'File "myFile.ts" must use snake_case naming in convex/. Rename to "my_file.ts".',
        },
      ],
    },
    {
      code: "1;",
      filename: at("getHTTPData.ts"),
      errors: [
        {
          message:
            'File "getHTTPData.ts" must use snake_case naming in convex/. Rename to "get_http_data.ts".',
        },
      ],
    },
    {
      code: "1;",
      filename: "C:\\app\\convex\\kebab-case.ts",
      errors: [{ messageId: "notSnakeCase" }],
    },
    // A dot is not snake_case either, so the suggestion replaces it instead of
    // repeating the same name.
    {
      code: "1;",
      filename: at("lib/user.helpers.ts"),
      errors: [
        {
          message:
            'File "user.helpers.ts" must use snake_case naming in convex/. Rename to "user_helpers.ts".',
        },
      ],
    },
  ],
});

// RuleTester has no cwd option, so these cases run the rule through Linter with
// a working directory that sits inside a folder named `convex`.
describe("snake-case-filenames: under convex/ means relative to the working directory", () => {
  const cwd = "/srv/convex/app";
  const linter = new Linter({ cwd });
  /** @type {import("eslint").Linter.Config[]} */
  const config = [
    {
      files: ["**/*.ts"],
      plugins: { "convex-rules": plugin },
      rules: { "convex-rules/snake-case-filenames": "error" },
    },
  ];
  const lint = (/** @type {string} */ file) =>
    linter
      .verify("1;", config, `${cwd}/${file}`)
      .map(({ ruleId }) => ruleId ?? "fatal");

  it("does not check src/component/ when a folder above the working directory is named convex", () => {
    assert.deepEqual(lint("src/component/myFile.ts"), []);
  });

  for (const file of ["convex/myFile.ts", "packages/x/convex/myFile.ts"]) {
    it(`still checks ${file}`, () => {
      assert.deepEqual(lint(file), ["convex-rules/snake-case-filenames"]);
    });
  }
});

tester.run("no-bare-v-any", rules["no-bare-v-any"], {
  valid: [
    { code: "const a = v.any();", filename: at("validators.ts") },
    { code: "const a = v.any();", filename: at("queries.test.ts") },
    { code: "const a = v.string();", filename: at("queries.ts") },
    { code: "const a = v['any']();", filename: at("queries.ts") },
  ],
  invalid: [
    {
      code: "const a = v.any();",
      filename: at("queries.ts"),
      errors: [{ messageId: "noBareVAny" }],
    },
  ],
});

tester.run("require-returns-validator", rules["require-returns-validator"], {
  valid: [
    { code: query("returns: 1") },
    { code: query("'returns': 1") },
    { code: "const a = query();" },
    { code: "const a = query(config);" },
    { code: "const a = other({});" },
  ],
  invalid: [
    {
      code: query("args: {}"),
      errors: [{ messageId: "missingReturns" }],
    },
    {
      code: query("...rest"),
      errors: [{ messageId: "missingReturns" }],
    },
  ],
});

tester.run("no-query-in-loop", rules["no-query-in-loop"], {
  valid: [
    { code: "for (const x of await ctx.db.query('t').take(5)) { use(x); }" },
    { code: "await Promise.all(ids.map((id) => ctx.db.get(id)));" },
    { code: "for (const id of ids) { run(() => ctx.db.get(id)); }" },
    { code: "ctx.db.insert('t', {});" },
    { code: "ctx['runQuery'](q);" },
    // The init and the for-of / for-in iterable run once, not per iteration.
    { code: "for (let d = await ctx.db.get(id); d; d = next(d)) { use(d); }" },
    { code: "for (const k in await ctx.db.get(id)) { use(k); }" },
  ],
  invalid: [
    {
      code: "for (const id of ids) { await ctx.db.get(id); }",
      errors: [{ messageId: "noQueryInLoop" }],
    },
    {
      code: "while (go) { await ctx.runQuery(q); }",
      errors: [{ messageId: "noQueryInLoop" }],
    },
    {
      code: "for (;;) ctx.db.query('t');",
      errors: [{ messageId: "noQueryInLoop" }],
    },
    // The iterable or condition of an inner loop still runs once per outer iteration.
    {
      code: "for (const user of users) { for (const doc of await ctx.db.query('docs').take(5)) { use(doc); } }",
      errors: [{ messageId: "noQueryInLoop" }],
    },
    {
      code: "for (const id of ids) { while (await ctx.db.get(id)) { step(); } }",
      errors: [{ messageId: "noQueryInLoopCondition" }],
    },
    // A condition or update runs on every iteration; the message says to fetch once before the loop.
    {
      code: "while (await ctx.db.get(id)) { step(); }",
      errors: [{ messageId: "noQueryInLoopCondition" }],
    },
    {
      code: "do { step(); } while (await ctx.runQuery(q));",
      errors: [{ messageId: "noQueryInLoopCondition" }],
    },
    {
      code: "for (let d = first; d; d = await ctx.db.get(d.next)) { use(d); }",
      errors: [{ messageId: "noQueryInLoopCondition" }],
    },
  ],
});

tester.run("no-filter-on-query", rules["no-filter-on-query"], {
  valid: [
    { code: "rows.filter((r) => r.x);" },
    { code: "(await ctx.db.query('t').collect()).filter((r) => r.x);" },
    { code: "ctx.db.query('t').withIndex('i');" },
    { code: "a['filter'](ctx.db.query);" },
  ],
  invalid: [
    {
      code: "ctx.db.query('t').filter((q) => q.eq(1, 1));",
      errors: [{ messageId: "noFilterOnQuery" }],
    },
    {
      code: "ctx.db.query('t').withIndex('i').filter((q) => q);",
      errors: [{ messageId: "noFilterOnQuery" }],
    },
  ],
});
