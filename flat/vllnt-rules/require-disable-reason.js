/**
 * Rule: require-disable-reason
 * Every `eslint-disable`, `eslint-disable-line` and `eslint-disable-next-line`
 * comment names the rules it turns off and gives a reason after ` -- `, a
 * reason with at least one letter. It also reports two ways around that:
 * an inline config (`/* eslint no-debugger: "off" *\/`, `/* global x: writable *\/`,
 * `/* exported x *\/`), which changes lint results for the whole file with no reason, and a disable comment that names a
 * `vllnt/*` rule, which would turn this guard off.
 * An inline config that turns this rule itself off, or down to a warning,
 * stops it from running or from failing lint, so no rule can report it; that case is left to review and release checks.
 * The disable comments are read with ESLint's own directive parser
 * (`sourceCode.getDisableDirectives()`), so a comment ESLint ignores, such as
 * `// eslint-disable` in a line comment, is ignored here too.
 */

/**
 * `SourceCode#getDisableDirectives()`, on ESLint 9 and 10, which ESLint's own
 * types leave out.
 *
 * @typedef {{
 *   justification: string;
 *   node: import("eslint").AST.Program["comments"][number];
 *   type: "disable" | "disable-line" | "disable-next-line" | "enable";
 *   value: string;
 * }} Directive
 * @typedef {import("eslint").SourceCode & {
 *   getDisableDirectives(): { directives: Directive[] };
 * }} DirectiveSource
 */

// ESLint's inline configs: `/* eslint <rule>: <severity> */`, `/* global(s) <name>: writable */` and
// `/* exported <name> */`; not `eslint-disable`, `eslint-enable` or `eslint-env`.
const INLINE_CONFIG = /^\s*(?:eslint|globals?|exported)\s/u;
// ESLint removes matching quotes around each rule name in a directive (`"vllnt/x"` is `vllnt/x`).
const QUOTED = /^(["']?)(.*)\1$/su;
const HAS_LETTER = /\p{L}/u;

/**
 * Column -1 puts the report before the comment, so a comment that turns off
 * every rule does not hide its own report (the same approach as
 * `unicorn/no-abusive-eslint-disable`).
 *
 * @param {import("eslint").AST.SourceLocation} loc
 */
function before(loc) {
  return { end: loc.end, start: { ...loc.start, column: -1 } };
}

/**
 * @param {import("eslint").Rule.RuleContext} context
 * @param {import("eslint").AST.Program["comments"][number]} comment
 */
function checkInlineConfig(context, comment) {
  // ESLint reads inline configs only from block comments.
  if (comment.type !== "Block" || !comment.loc) return;
  if (!INLINE_CONFIG.test(comment.value)) return;
  context.report({ loc: before(comment.loc), messageId: "inlineConfig" });
}

/**
 * @param {Directive} directive
 * @returns {string | undefined} the message id to report, if any
 */
function problem({ justification, value }) {
  // The same parsing as ESLint: split on commas, strip matching quotes, drop
  // empty names. No name left (``, `""`, `,`) means every rule. ESLint 9
  // collects the names in a plain object, where `__proto__` adds no key, so a
  // list of only `__proto__` also means every rule there.
  const names = value
    .split(",")
    .map((name) => name.trim().replace(QUOTED, "$2"))
    .filter((name) => name !== "" && name !== "__proto__");
  if (names.length === 0) return "missingRules";
  if (names.some((name) => name.startsWith("vllnt/"))) return "guardDisabled";
  if (!HAS_LETTER.test(justification)) return "missingReason";
  return;
}

/**
 * @param {import("eslint").Rule.RuleContext} context
 * @param {Directive} directive
 */
function checkDirective(context, directive) {
  const { node, type, value } = directive;
  if (type === "enable" || !node.loc) return;
  const messageId = problem(directive);
  if (!messageId) return;
  context.report({
    data: { directive: `eslint-${type}`, rules: value.trim() },
    loc: before(node.loc),
    messageId,
  });
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  create(context) {
    const sourceCode = /** @type {DirectiveSource} */ (context.sourceCode);
    return {
      Program() {
        sourceCode.getAllComments().forEach((comment) => {
          checkInlineConfig(context, comment);
        });
        sourceCode.getDisableDirectives().directives.forEach((directive) => {
          checkDirective(context, directive);
        });
      },
    };
  },

  meta: {
    docs: {
      description:
        "Require every eslint-disable comment to name its rules and give a reason after ` -- `; ban inline rule configs and disabling `vllnt/*` rules",
    },
    messages: {
      guardDisabled:
        "`{{directive}} {{rules}}` turns off a foundation guard. The `vllnt/*` rules cannot be disabled in code; fix the code, or change the preset if the rule is wrong.",
      inlineConfig:
        "Inline configs (`eslint`, `global`, `exported`) are not allowed: they change lint results for the whole file with no reason. Use `eslint-disable-next-line <rule> -- <why this case is safe>`, or change eslint.config.",
      missingReason:
        "`{{directive}} {{rules}}` gives no reason (it needs at least one letter). Add one after ` -- `: `{{directive}} {{rules}} -- <why this case is safe>`.",
      missingRules:
        "`{{directive}}` turns off every rule. Name the rules and give a reason: `{{directive}} <rule> -- <why this case is safe>`.",
    },
    schema: [],
    type: "suggestion",
  },
};

export default rule;
