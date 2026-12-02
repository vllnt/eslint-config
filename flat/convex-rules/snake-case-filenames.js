/**
 * Rule: snake-case-filenames
 * Files in convex/ must use snake_case naming (underscores, not hyphens).
 * Reports once per file on the Program node.
 *
 * "In convex/" is decided from the path below the lint working directory, so
 * folders above it (a checkout inside a folder named convex) do not count.
 * A declaration file is named by what comes before `.d.ts`. The suggested name
 * turns camelCase, hyphens and dots into snake_case (`user.helpers.ts` to
 * `user_helpers.ts`).
 *
 * Exempt: _generated/, uppercase-starting names, non-TS files.
 */

import { getFilename, getBasename } from './_utils.js'

const SNAKE_CASE_RE = /^[a-z][a-z0-9_]*$/

/**
 * @param {string} name
 * @returns {string}
 */
function suggest(name) {
  return name
    .replaceAll(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replaceAll(/[-.]/g, '_')
    .toLowerCase()
}

/**
 * The file path below the lint working directory, starting with `/`, or the
 * whole path when the file is outside it.
 *
 * @param {import("eslint").Rule.RuleContext} context
 * @param {string} filePath
 * @returns {string}
 */
function pathBelowCwd(context, filePath) {
  // `context.getCwd()` is the ESLint 9 fallback; ESLint 10 only has `context.cwd`.
  const cwd = (context.cwd ?? context.getCwd?.() ?? '')
    .replaceAll('\\', '/')
    .replace(/\/$/, '')
  return cwd && filePath.startsWith(`${cwd}/`) ? filePath.slice(cwd.length) : filePath
}

/**
 * @param {string} fileName
 * @returns {{ name: string, ext: string }}
 */
function splitExtension(fileName) {
  const ext = fileName.endsWith('.d.ts') ? '.d.ts' : (fileName.match(/\.[^.]+$/)?.[0] ?? '')
  return { name: fileName.slice(0, fileName.length - ext.length), ext }
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Files in convex/ must use snake_case naming (no hyphens)',
    },
    fixable: null,
    hasSuggestions: true,
    messages: {
      notSnakeCase:
        'File "{{filename}}" must use snake_case naming in convex/. Rename to "{{suggested}}".',
    },
    schema: [],
  },

  create(context) {
    const filePath = getFilename(context)
    const projectPath = pathBelowCwd(context, filePath)

    if (!projectPath.includes('/convex/')) return {}
    if (projectPath.includes('/_generated/')) return {}
    if (!filePath.endsWith('.ts') && !filePath.endsWith('.mjs')) return {}

    const fullBasename = getBasename(filePath)
    const { name: baseName, ext } = splitExtension(fullBasename)

    if (
      baseName.length > 0 &&
      baseName[0] === baseName[0].toUpperCase() &&
      baseName[0] !== baseName[0].toLowerCase()
    ) {
      return {}
    }

    if (SNAKE_CASE_RE.test(baseName)) return {}

    return {
      Program(node) {
        context.report({
          node,
          messageId: 'notSnakeCase',
          data: {
            filename: fullBasename,
            suggested: suggest(baseName) + ext,
          },
        })
      },
    }
  },
}

export default rule
