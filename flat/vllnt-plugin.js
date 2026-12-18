/**
 * The `vllnt` ESLint plugin: the foundation guards that keep a project on
 * `@vllnt/eslint-config` and `@vllnt/typescript` (turned on by
 * `core/foundation.js`), and rules that replace an upstream rule
 * (`no-array-method-this-argument`, turned on by `core/unicorn.js`).
 *
 * Bundled with @vllnt/eslint-config and turned on by every language preset.
 * No `vllnt/*` rule can be disabled in code.
 */

import foundationTsconfig from "./vllnt-rules/foundation-tsconfig.js";
import noArrayMethodThisArgument from "./vllnt-rules/no-array-method-this-argument.js";
import requireDisableReason from "./vllnt-rules/require-disable-reason.js";

const plugin = {
  meta: {
    name: "eslint-plugin-vllnt",
    version: "1.0.0",
  },
  rules: {
    "foundation-tsconfig": foundationTsconfig,
    "no-array-method-this-argument": noArrayMethodThisArgument,
    "require-disable-reason": requireDisableReason,
  },
};

export default plugin;
