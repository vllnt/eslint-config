/**
 * Rule: no-query-in-loop
 * Flags ctx.db.query(), ctx.db.get(), and ctx.runQuery() that run once per loop
 * iteration: in a loop body, in the condition of a while, do-while or for loop,
 * or in a for loop's update, also when the loop is nested in another loop.
 * These cause N+1 query performance issues. Use Promise.all() with .map() instead.
 *
 * NOT flagged:
 *   - Promise.all(items.map(id => ctx.db.get(id))) — .map() creates a function boundary
 *   - for (const x of await ctx.db.query(...).take(500)) — the iterable (or a for
 *     loop's init) runs once, unless that loop itself sits inside another loop
 */

const LOOP_STATEMENT_TYPES = new Set([
  'ForStatement',
  'WhileStatement',
  'ForOfStatement',
  'ForInStatement',
  'DoWhileStatement',
])

const FUNCTION_BOUNDARY_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
])

/**
 * @param {import("estree").CallExpression} node
 * @returns {boolean}
 */
function isConvexDbCall(node) {
  const { callee } = node

  if (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.object.type === 'Identifier' &&
    callee.object.name === 'ctx' &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'runQuery'
  ) {
    return true
  }

  if (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.object.type === 'MemberExpression' &&
    !callee.object.computed &&
    callee.object.object.type === 'Identifier' &&
    callee.object.object.name === 'ctx' &&
    callee.object.property.type === 'Identifier' &&
    callee.object.property.name === 'db' &&
    callee.property.type === 'Identifier' &&
    (callee.property.name === 'query' || callee.property.name === 'get')
  ) {
    return true
  }

  return false
}

/**
 * Whether `child` of `loop` runs once per iteration: the body, or the test and
 * update of while, do-while and for loops. A for init and a for-of / for-in
 * iterable run once.
 *
 * @param {import("eslint").Rule.Node} loop
 * @param {import("eslint").Rule.Node} child
 * @returns {boolean}
 */
function runsPerIteration(loop, child) {
  return (
    ('body' in loop && loop.body === child) ||
    ('test' in loop && loop.test === child) ||
    ('update' in loop && loop.update === child)
  )
}

/**
 * Whether `node` runs once per iteration of some enclosing loop in the same
 * function. A part of a loop that runs once (its init or iterable) is still
 * repeated when that loop sits inside another loop, so the walk goes on up.
 *
 * @param {import("eslint").Rule.Node} node
 * @returns {boolean}
 */
function isRepeatedByLoop(node) {
  let current = node
  while (current.parent) {
    const parent = current.parent

    if (FUNCTION_BOUNDARY_TYPES.has(parent.type)) {
      return false
    }

    if (LOOP_STATEMENT_TYPES.has(parent.type) && runsPerIteration(parent, current)) {
      return true
    }

    current = parent
  }
  return false
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Prevent N+1 queries by disallowing ctx.db.query/get/runQuery that run once per loop iteration',
    },
    messages: {
      noQueryInLoop:
        'Database query/get inside a loop creates N+1 performance issues. Use Promise.all() with .map() for batch fetching.',
    },
    schema: [],
  },

  create(context) {
    return {
      CallExpression(node) {
        if (!isConvexDbCall(node)) return

        if (isRepeatedByLoop(node)) {
          context.report({
            node,
            messageId: 'noQueryInLoop',
          })
        }
      },
    }
  },
}

export default rule
