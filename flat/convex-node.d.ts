import type { Linter } from "eslint";

/**
 * Full Convex preset: the shared `ignores`, every `_generated/` folder, `nodejs`, `convex`, and the adjustments Convex file names, API names, `null` and sequential awaits need. A project's config is `[...convexNode]` plus its own ignores.
 */
export declare const convexNode: Linter.Config[];
export default convexNode;
