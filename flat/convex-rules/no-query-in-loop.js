/**
 * Rule: no-query-in-loop
 * Flags ctx.db.query(), ctx.db.get(), and ctx.runQuery() that run once per loop
 * iteration: in a loop body, in the condition of a while, do-while or for loop,
 * or in a for loop's update, also when the loop is nested in another loop.
 * These cause N+1 query performance issues. Use Promise.all() with .map() instead,
 * or, for a query in a loop condition or update, fetch once before the loop.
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
 * Which part of `loop` `child` is when it runs once per iteration: the body
 * (`'body'`), or the test or update of while, do-while and for loops
 * (`'condition'`). A for init and a for-of / for-in iterable run once (`null`).
 *
 * @param {import("eslint").Rule.Node} loop
 * @param {import("eslint").Rule.Node} child
 * @returns {'body' | 'condition' | null}
 */
function repeatedPart(loop, child) {
  if ('body' in loop && loop.body === child) return 'body'
  if (('test' in loop && loop.test === child) || ('update' in loop && loop.update === child)) {
    return 'condition'
  }
  return null
}

/**
 * The part of the nearest enclosing loop in the same function that runs `node`
 * once per iteration (see `repeatedPart`), or `null` when no loop repeats it. A
 * part of a loop that runs once (its init or iterable) is still repeated when
 * that loop sits inside another loop, so the walk goes on up.
 *
 * @param {import("eslint").Rule.Node} node
 * @returns {'body' | 'condition' | null}
 */
function loopPartRepeating(node) {
  let current = node
  while (current.parent) {
    const parent = current.parent

    if (FUNCTION_BOUNDARY_TYPES.has(parent.type)) {
      return null
    }

    const part = LOOP_STATEMENT_TYPES.has(parent.type) ? repeatedPart(parent, current) : null
    if (part !== null) {
      return part
    }

    current = parent
  }
  return null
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
      noQueryInLoopCondition:
        'Database query/get in a loop condition or update runs on every iteration and creates N+1 performance issues. Fetch the data once before the loop, or batch the reads with Promise.all() and .map().',
    },
    schema: [],
  },

  create(context) {
    return {
      CallExpression(node) {
        if (!isConvexDbCall(node)) return

        const part = loopPartRepeating(node)
        if (part !== null) {
          context.report({
            node,
            messageId: part === 'condition' ? 'noQueryInLoopCondition' : 'noQueryInLoop',
          })
        }
      },
    }
  },
}

export default rule
