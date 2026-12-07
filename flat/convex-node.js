import { convex } from "./convex.js";
import { TEST_FILES } from "./core/good-practices.js";
import { restrictedSyntax } from "./core/typescript.js";
import { preventAbbreviationsOptions } from "./core/unicorn.js";
import { ignores } from "./ignores.js";
import { nodejs } from "./nodejs.js";

const CONVEX_DIRS = ["**/convex/**", "**/src/component/**"];
const CONVEX_FILES = CONVEX_DIRS.map((directory) => `${directory}/*.ts`);
// A component's client wrapper and React hooks call the same Convex APIs.
const CONVEX_API_FILES = [
  ...CONVEX_FILES,
  "**/src/client/**/*.{ts,tsx}",
  "**/src/react/**/*.{ts,tsx}",
];

/**
 * Full Convex preset: the shared `ignores`, every `_generated/` folder, `nodejs`, `convex`, and the adjustments Convex file names, API names, `null` and sequential awaits need. A project's config is `[...convexNode]` plus its own ignores.
 */
export const convexNode = [
  ...ignores,
  {
    // Convex and convex-test generate these, Convex leaves them out of its
    // tsconfig.json and starts each with `/* eslint-disable */`.
    ignores: ["**/_generated/**"],
  },
  ...nodejs,
  ...convex,
  {
    // Convex names files in snake_case (`node_actions.ts`), which
    // `convex-rules/snake-case-filenames` checks instead.
    files: CONVEX_FILES,
    rules: { "unicorn/filename-case": "off" },
  },
  {
    // Names from the Convex API: `args` in `handler: async (ctx, args)`, the
    // `Doc` type, and the `paginationOpts` and `numItems` fields.
    files: CONVEX_API_FILES,
    rules: {
      "unicorn/prevent-abbreviations": [
        "error",
        {
          ...preventAbbreviationsOptions,
          ignore: [
            ...preventAbbreviationsOptions.ignore,
            "^Doc$",
            "^numItems$",
            "^paginationOpts$",
          ],
          replacements: {
            ...preventAbbreviationsOptions.replacements,
            args: false,
          },
        },
      ],
    },
  },
  {
    // Convex returns and stores `null`: `v.null()`, `db.get` of a missing
    // document, the first pagination cursor.
    files: CONVEX_DIRS,
    rules: { "unicorn/no-null": "off" },
  },
  {
    // Steps in one Convex transaction, or in one test, often must await in
    // order, so `for...of` is allowed there. Other loops stay banned.
    files: [...CONVEX_FILES, ...TEST_FILES],
    rules: {
      "functional/no-loop-statements": "off",
      "no-restricted-syntax": [
        "error",
        ...restrictedSyntax,
        {
          message:
            "Unexpected loop. Use map or reduce, or for...of when each step must await the one before.",
          selector:
            "ForStatement, ForInStatement, WhileStatement, DoWhileStatement",
        },
      ],
    },
  },
  {
    // `@convex-dev/import-wrong-runtime` 5.0.1 reports a `"use node"` file that
    // imports another `"use node"` module, although both run in Node.js.
    files: CONVEX_DIRS.map((directory) => `${directory}/node_actions.ts`),
    rules: { "@convex-dev/import-wrong-runtime": "off" },
  },
];

export default convexNode;
