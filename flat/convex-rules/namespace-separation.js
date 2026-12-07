/**
 * Rule: namespace-separation
 * Enforces that Convex factory functions only appear in their designated files:
 *   - query / internalQuery -> queries.ts
 *   - mutation / internalMutation -> mutations.ts or internal_mutations.ts
 *   - action / internalAction -> actions.ts or node_actions.ts
 */

import { getBasename, getConvexFactory, getFilename } from "./_utils.js";

/**
 * @param {string} factoryType
 * @returns {{ expectedFile: string; isAllowed: (basename: string) => boolean } | undefined}
 */
function getAllowedFile(factoryType) {
  switch (factoryType) {
    case "query":
    case "internalQuery":
      return {
        expectedFile: "queries.ts",
        isAllowed: (b) => b === "queries.ts",
      };
    case "mutation":
    case "internalMutation":
      return {
        expectedFile: "mutations.ts or internal_mutations.ts",
        isAllowed: (b) => b === "mutations.ts" || b === "internal_mutations.ts",
      };
    case "action":
    case "internalAction":
      return {
        expectedFile: "actions.ts or node_actions.ts",
        isAllowed: (b) => b === "actions.ts" || b === "node_actions.ts",
      };
    default:
      return;
  }
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  create(context) {
    const filename = getFilename(context);
    const basename = getBasename(filename);

    return {
      ExportNamedDeclaration(node) {
        const decl = node.declaration;
        if (decl?.type !== "VariableDeclaration") return;

        decl.declarations.forEach((declarator) => {
          const factory = declarator.init && getConvexFactory(declarator.init);
          const allowed = factory && getAllowedFile(factory.factoryType);
          if (!factory || !allowed || allowed.isAllowed(basename)) return;

          context.report({
            data: {
              actualFile: basename,
              expectedFile: allowed.expectedFile,
              factoryType: factory.factoryType,
            },
            messageId: "wrongNamespace",
            node: declarator,
          });
        });
      },
    };
  },

  meta: {
    docs: {
      description:
        "Convex factory functions must be in their designated namespace files",
    },
    messages: {
      wrongNamespace:
        '{{factoryType}}() exports must be in {{expectedFile}}, not "{{actualFile}}". Move this function to the correct file.',
    },
    schema: [],
    type: "problem",
  },
};

export default rule;
