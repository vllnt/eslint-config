/**
 * eslint-plugin-convex-rules
 *
 * Custom ESLint rules enforcing Convex backend best practices:
 * structure, naming, query optimization, and type safety.
 *
 * Bundled with @vllnt/eslint-config — consumed via the convex preset.
 */

import namespaceSeparation from "./convex-rules/namespace-separation.js";
import noBareVAny from "./convex-rules/no-bare-v-any.js";
import noFilterOnQuery from "./convex-rules/no-filter-on-query.js";
import noQueryInLoop from "./convex-rules/no-query-in-loop.js";
import requireReturnsValidator from "./convex-rules/require-returns-validator.js";
import snakeCaseFilenames from "./convex-rules/snake-case-filenames.js";
import standardFilenames from "./convex-rules/standard-filenames.js";

const plugin = {
  meta: {
    name: "eslint-plugin-convex-rules",
    version: "1.0.0",
  },
  rules: {
    "namespace-separation": namespaceSeparation,
    "no-bare-v-any": noBareVAny,
    "no-filter-on-query": noFilterOnQuery,
    "no-query-in-loop": noQueryInLoop,
    "require-returns-validator": requireReturnsValidator,
    "snake-case-filenames": snakeCaseFilenames,
    "standard-filenames": standardFilenames,
  },
};

export default plugin;
