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
 * when the receiver is `any`. Without type information it reports what unicorn
 * reports. It never fixes the code: it suggests removing the argument.
 */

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
 * The argument position a `this` argument would take in this call, if any.
 *
 * @param {CallNode} node
 * @returns {Candidate | undefined}
 */
function candidate(node) {
  const { arguments: callArguments, callee, optional } = node;
  if (callee.type !== "MemberExpression" || callee.computed || optional) return;
  if (callee.property.type !== "Identifier") return;
  const name = callee.property.name;
  const isArray =
    callee.object.type === "Identifier" && callee.object.name === "Array";
  if (isArray && STATIC_METHODS.has(name) && callArguments.length === 3) {
    return isNotAFunction(callArguments[1])
      ? undefined
      : { index: 2, method: `Array.${name}()` };
  }
  if (!METHODS.has(name) || callArguments.length !== 2) return;
  return isNotAFunction(callArguments[0])
    ? undefined
    : { index: 1, method: `.${name}()` };
}

/**
 * With type information: the argument fills a `thisArg` parameter, or the
 * receiver is `any`, so no signature can say.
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
  if (node.callee.type !== "MemberExpression") return false;
  const receiver = services.esTreeNodeToTSNodeMap.get(node.callee.object);
  return checker.typeToString(checker.getTypeAtLocation(receiver)) === "any";
}

/**
 * @param {import("eslint").Rule.RuleContext} context
 * @param {CallNode} node
 * @param {Candidate} found
 */
function report(context, node, found) {
  const argument = node.arguments[found.index];
  const previous = node.arguments[found.index - 1];
  if (!argument?.range || !previous?.range) return;
  const range = /** @type {[number, number]} */ ([
    previous.range[1],
    argument.range[1],
  ]);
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
