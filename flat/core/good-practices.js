import functionalPlugin from "eslint-plugin-functional";
import writeGoodCommentsImport from "eslint-plugin-write-good-comments";

import { withLegacyContext } from "./compat.js";

// The plugin ships no types.
const writeGoodCommentsPlugin =
  /** @type {{ rules: Record<string, import("eslint").Rule.RuleModule> }} */ (
    writeGoodCommentsImport
  );

// Test, spec and e2e files in every language the presets lint.
export const TEST_FILES = ["**/*.{test,spec,e2e}.{ts,tsx,mts,cts,js,mjs}"];

export const goodPractices = {
  plugins: {
    functional: functionalPlugin,
    "write-good-comments": withLegacyContext(writeGoodCommentsPlugin),
  },
  rules: {
    "functional/functional-parameters": [
      "error",
      {
        allowArgumentsKeyword: false,
        allowRestParameter: true,
        enforceParameterCount: false,
      },
    ],
    "functional/no-loop-statements": "error",
    "functional/readonly-type": ["error", "keyword"],
    "max-depth": ["error", 3],
    "max-lines-per-function": [
      "error",
      {
        max: 30,
        skipBlankLines: true,
        skipComments: true,
      },
    ],
    "max-params": ["error", 3],
    "no-async-promise-executor": "error",
    "no-console": ["error", { allow: ["debug", "error", "info", "warn"] }],
    "no-param-reassign": "error",
    "no-unreachable-loop": "error",
    "prefer-const": "error",
    // The passive-voice check flags the usual wording of API docs ("is
    // returned"), and the word lists flag code and domain words. The weasel and
    // wordy checks stay on for every other word.
    "write-good-comments/write-good-comments": [
      "error",
      {
        passive: false,
        whitelist: ["only", "Only", "purchase", "typeof", "validate"],
      },
    ],
  },
};

// `.jsx` components get the same overrides as `.tsx` ones (react and nextjs only).
export const goodPracticesTsx = {
  files: ["**/*.tsx", "**/*.jsx"],
  rules: {
    "max-lines-per-function": [
      "error",
      {
        max: 70,
        skipBlankLines: true,
        skipComments: true,
      },
    ],
  },
};

export const goodPracticesTest = {
  files: TEST_FILES,
  rules: {
    "max-lines-per-function": "off",
  },
};
