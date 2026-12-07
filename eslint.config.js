import { ANY_FORMAT, namingConvention } from "./flat/core/typescript.js";
import { ignores } from "./flat/ignores.js";
import { nodejs } from "./flat/nodejs.js";

// The package lints its shipped presets and plugins, and this file, with its
// own `nodejs` preset. Tests and scripts are type-checked by `pnpm typecheck`.
export default [
  ...ignores,
  { ignores: ["scripts/**", "tests/**"] },
  ...nodejs,
  {
    // tsconfig.json covers tests and scripts; the two tsconfig.eslint files
    // cover the files linted here.
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.eslint.json", "./tsconfig.eslint-types.json"],
        projectService: false,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // A rule's visitor methods are named after the node types ESLint calls
    // them for (`CallExpression`, `Program`, `Program:exit`).
    files: ["flat/convex-rules/*.js", "flat/vllnt-rules/*.js"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...namingConvention,
        {
          filter: { match: true, regex: "^[A-Z][A-Za-z]*(:exit)?$" },
          format: ANY_FORMAT,
          selector: "objectLiteralMethod",
        },
      ],
    },
  },
];
