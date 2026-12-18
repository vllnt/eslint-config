/**
 * Rule: no-array-method-this-argument
 * Reports a `this` argument passed to an array method (`.map(callback, value)`)
 * or to `Array.from(items, callback, value)`, like
 * `unicorn/no-array-method-this-argument`, which it replaces in the presets.
 *
 * Unicorn's rule reads no types, so it reports every two-argument call of a
 * method named `map`, `forEach`, `filter` and the like. Data-first APIs such as
 * Effect, Option and Stream (`Effect.forEach(items, callback)`) match that
 * shape, and unicorn's fix deletes their callback. With type information, this
 * rule reports only when the argument fills a parameter named `thisArg`, as in
 * the TypeScript library types of arrays, typed arrays and `Array.from`, or
 * when the method is `any`, so no signature can say. Without type information
 * it reports what unicorn reports. It never fixes the code: it suggests
 * removing the argument.
 */

import ts from "typescript";

const METHODS = new Set([
  "every",
  "filter",
  "find",
  "findIndex",
  "findLast",
  "findLastIndex",
  "flatMap",
  "forEach",
  "map",
  "some",
]);
const STATIC_METHODS = new Set(["from", "fromAsync"]);

// Callees that are not arrays, such as lodash and React.Children (unicorn's list).
const IGNORED_CALLEES = new Set([
  "$.map",
  "Children.forEach",
  "Children.map",
  "R.filter",
  "R.find",
  "R.findIndex",
  "R.findLast",
  "R.findLastIndex",
  "R.forEach",
  "R.map",
  "React.Children.forEach",
  "React.Children.map",
  "Vue.filter",
  "jQuery.map",
  ...["_", "lodash", "underscore"].flatMap((library) =>
    [
      "every",
      "filter",
      "find",
      "findIndex",
      "findLast",
      "findLastIndex",
      "map",
      "some",
    ].map((method) => `${library}.${method}`),
  ),
  "_.flatMap",
  "_.forEach",
  "lodash.flatMap",
  "lodash.forEach",
]);

// Arguments that cannot be a callback, or that seldom are (unicorn's list).
const NOT_A_FUNCTION = new Set([
  "ArrayExpression",
  "AssignmentExpression",
  "AwaitExpression",
  "BinaryExpression",
  "ClassExpression",
  "Literal",
  "NewExpression",
  "ObjectExpression",
  "TaggedTemplateExpression",
  "TemplateLiteral",
  "ThisExpression",
  "UnaryExpression",
  "UpdateExpression",
]);

/**
 * @typedef {Parameters<NonNullable<import("eslint").Rule.RuleListener["CallExpression"]>>[0]} CallNode
 * @typedef {CallNode["arguments"][number]} Argument
 * @typedef {{ index: number; method: string }} Candidate
 * @typedef {{
 *   esTreeNodeToTSNodeMap: { get(node: unknown): import("typescript").Node };
 *   program: import("typescript").Program;
 * }} TypedServices
 */

/**
 * @param {Argument | undefined} node
 * @returns {boolean}
 */
function isNotAFunction(node) {
  if (!node) return true;
  if (NOT_A_FUNCTION.has(node.type)) return true;
  if (node.type === "Identifier") return node.name === "undefined";
  if (node.type !== "CallExpression") return false;
  const { callee } = node;
  return !(
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.property.type === "Identifier" &&
    callee.property.name === "bind"
  );
}

/**
 * A callee's dotted name (`React.Children.map`), or undefined when a part
 * is not a plain name.
 *
 * @param {CallNode["callee"]} node
 * @returns {string | undefined}
 */
function dottedName(node) {
  if (node.type === "Identifier") return node.name;
  if (node.type !== "MemberExpression" || node.computed) return;
  if (node.property.type !== "Identifier") return;
  const object = dottedName(/** @type {CallNode["callee"]} */ (node.object));
  return object === undefined ? undefined : `${object}.${node.property.name}`;
}

/**
 * The argument position a `this` argument would take in this call, if any.
 *
 * @param {CallNode} node
 * @returns {Candidate | undefined}
 */
function candidate(node) {
  const { arguments: callArguments, callee, optional } = node;
  if (callee.type !== "MemberExpression" || callee.computed || optional) return;
  if (callee.property.type !== "Identifier") return;
  // A spread hides which argument lands where.
  if (callArguments.some(({ type }) => type === "SpreadElement")) return;
  const name = callee.property.name;
  const isArray =
    callee.object.type === "Identifier" &&
    callee.object.name === "Array" &&
    !callee.optional;
  if (isArray && STATIC_METHODS.has(name) && callArguments.length === 3) {
    return isNotAFunction(callArguments[1])
      ? undefined
      : { index: 2, method: `Array.${name}()` };
  }
  if (!METHODS.has(name) || callArguments.length !== 2) return;
  if (IGNORED_CALLEES.has(dottedName(callee) ?? "")) return;
  return isNotAFunction(callArguments[0])
    ? undefined
    : { index: 1, method: `.${name}()` };
}

/**
 * With type information: the argument fills a `thisArg` parameter, or the
 * method is `any` (an `any` receiver, or an `any` member), so no signature
 * can say.
 *
 * @param {TypedServices} services
 * @param {CallNode} node
 * @param {number} index
 * @returns {boolean}
 */
function fillsThisArgument(services, node, index) {
  const checker = services.program.getTypeChecker();
  const call = /** @type {import("typescript").CallExpression} */ (
    services.esTreeNodeToTSNodeMap.get(node)
  );
  const parameter = checker.getResolvedSignature(call)?.getParameters()[index];
  if (parameter) return parameter.getName() === "thisArg";
  const method = checker.getTypeAtLocation(
    services.esTreeNodeToTSNodeMap.get(node.callee),
  );
  const type = checker.getBaseConstraintOfType(method) ?? method;
  return (type.flags & ts.TypeFlags.Any) !== 0;
}

/** @typedef {import("eslint").AST.Token} Token */

/**
 * The first and last token of the outermost parentheses around a node, or
 * the node itself when it has none.
 *
 * @param {import("eslint").SourceCode} sourceCode
 * @param {Token | Argument} first
 * @param {Token | Argument} last
 * @returns {[Token | Argument, Token | Argument]}
 */
function outermost(sourceCode, first, last) {
  const before = /** @type {Token | null} */ (sourceCode.getTokenBefore(first));
  const after = /** @type {Token | null} */ (sourceCode.getTokenAfter(last));
  return before?.value === "(" && after?.value === ")"
    ? outermost(sourceCode, before, after)
    : [first, last];
}

/**
 * The range that removes an argument after the first: from the comma before
 * it to its outermost closing parenthesis, keeping comments before the comma.
 *
 * @param {import("eslint").SourceCode} sourceCode
 * @param {Argument} argument
 * @returns {[number, number] | undefined}
 */
function removalRange(sourceCode, argument) {
  const [first, last] = outermost(sourceCode, argument, argument);
  const comma = /** @type {Token | null} */ (sourceCode.getTokenBefore(first));
  if (comma?.value !== "," || !last.range) return;
  return [comma.range[0], last.range[1]];
}

/**
 * @param {import("eslint").Rule.RuleContext} context
 * @param {CallNode} node
 * @param {Candidate} found
 */
function report(context, node, found) {
  const argument = node.arguments[found.index];
  if (!argument) return;
  const range = removalRange(context.sourceCode, argument);
  if (!range) return;
  context.report({
    data: { method: found.method },
    messageId: "thisArgument",
    node: argument,
    suggest: [
      { fix: (fixer) => fixer.removeRange(range), messageId: "removeArgument" },
    ],
  });
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  create(context) {
    const services = /** @type {Partial<TypedServices> | undefined} */ (
      context.sourceCode.parserServices
    );
    const typed =
      services?.program && services.esTreeNodeToTSNodeMap
        ? /** @type {TypedServices} */ (services)
        : undefined;
    return {
      CallExpression(node) {
        const found = candidate(node);
        if (!found) return;
        if (typed && !fillsThisArgument(typed, node, found.index)) return;
        report(context, node, found);
      },
    };
  },

  meta: {
    docs: {
      description:
        "Disallow a `this` argument in array methods and `Array.from`, using types to skip data-first calls such as `Effect.forEach(items, callback)`",
    },
    hasSuggestions: true,
    messages: {
      removeArgument: "Remove the `this` argument.",
      thisArgument:
        "`{{method}}` passes a `this` argument to its callback. Pass the callback alone, and bind it first (`callback.bind(value)`) if it reads `this`.",
    },
    schema: [],
    type: "suggestion",
  },
};

export default rule;
