/**
 * Rule: standard-filenames
 * Convex factory exports (query, mutation, action, etc.) must live in
 * standard-named files: queries.ts, mutations.ts, actions.ts, or internal_mutations.ts.
 */

import {
  getBasename,
  getConvexFactory,
  getFilename,
  STANDARD_CONVEX_FILENAMES,
} from "./_utils.js";

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  create(context) {
    const filename = getFilename(context);
    const basename = getBasename(filename);

    if (STANDARD_CONVEX_FILENAMES.has(basename)) {
      return {};
    }

    return {
      ExportNamedDeclaration(node) {
        const decl = node.declaration;
        if (decl?.type !== "VariableDeclaration") return;

        decl.declarations.forEach((declarator) => {
          const factory = declarator.init && getConvexFactory(declarator.init);
          if (!factory) return;

          context.report({
            data: {
              factoryType: factory.factoryType,
              filename: basename,
            },
            messageId: "wrongFilename",
            node: declarator,
          });
        });
      },
    };
  },

  meta: {
    docs: {
      description:
        "Convex factory exports must be in standard-named files (queries.ts, mutations.ts, actions.ts, internal_mutations.ts, node_actions.ts)",
    },
    messages: {
      wrongFilename:
        'Convex {{factoryType}}() exports must be in a standard-named file (queries.ts, mutations.ts, actions.ts, internal_mutations.ts, or node_actions.ts). Found in "{{filename}}".',
    },
    schema: [],
    type: "problem",
  },
};

export default rule;
