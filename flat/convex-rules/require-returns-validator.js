/**
 * Rule: require-returns-validator
 * All Convex query/mutation/action factory calls must include a `returns` property
 * in their configuration object.
 */

import { getConvexFactory } from "./_utils.js";

/**
 * @typedef {Extract<import("eslint").Rule.Node, { type: "CallExpression" }>["arguments"][number]} Argument
 */

/**
 * @param {Extract<Argument, { type: "ObjectExpression" }>} objectNode
 * @param {string} keyName
 * @returns {boolean}
 */
function hasProperty(objectNode, keyName) {
  return objectNode.properties.some(
    (property) =>
      property.type === "Property" &&
      !property.computed &&
      ((property.key.type === "Identifier" && property.key.name === keyName) ||
        (property.key.type === "Literal" && property.key.value === keyName)),
  );
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  create(context) {
    return {
      CallExpression(node) {
        const factory = getConvexFactory(node);
        if (!factory) return;

        const configArgument = node.arguments[0];
        if (configArgument?.type !== "ObjectExpression") return;

        if (!hasProperty(configArgument, "returns")) {
          context.report({
            data: { factoryType: factory.factoryType },
            messageId: "missingReturns",
            node,
          });
        }
      },
    };
  },

  meta: {
    docs: {
      description:
        "All Convex factory functions must include a `returns` validator in their config object",
    },
    messages: {
      missingReturns:
        "Convex {{factoryType}}() must have a `returns` validator. Add `returns: v.null()` or the appropriate validator.",
    },
    schema: [],
    type: "problem",
  },
};

export default rule;
