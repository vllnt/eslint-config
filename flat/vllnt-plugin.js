/**
 * The `vllnt` ESLint plugin: rules that keep a project on the strict
 * foundation (`@vllnt/eslint-config` and `@vllnt/typescript`).
 *
 * Bundled with @vllnt/eslint-config and turned on by every language preset.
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
