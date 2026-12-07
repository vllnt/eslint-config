/**
 * Rule: require-disable-reason
 * Every `eslint-disable`, `eslint-disable-line` and `eslint-disable-next-line`
 * comment names the rules it turns off and gives a reason after ` -- `.
 * The comments are read with ESLint's own directive parser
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

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  create(context) {
    const sourceCode = /** @type {DirectiveSource} */ (context.sourceCode);
    return {
      Program() {
        const { directives } = sourceCode.getDisableDirectives();
        directives.forEach(({ justification, node, type, value }) => {
          if (type === "enable" || !node.loc) return;
          const directive = `eslint-${type}`;
          const rules = value.trim();
          // Column -1 puts the report before the comment, so a comment that
          // turns off every rule does not hide its own report (the same
          // approach as `unicorn/no-abusive-eslint-disable`).
          const loc = {
            end: node.loc.end,
            start: { ...node.loc.start, column: -1 },
          };
          if (rules === "") {
            context.report({
              data: { directive },
              loc,
              messageId: "missingRules",
            });
          } else if (justification.trim() === "") {
            context.report({
              data: { directive, rules },
              loc,
              messageId: "missingReason",
            });
          }
        });
      },
    };
  },

  meta: {
    docs: {
      description:
        "Require every eslint-disable comment to name its rules and give a reason after ` -- `",
    },
    messages: {
      missingReason:
        "`{{directive}} {{rules}}` gives no reason. Add one after ` -- `: `{{directive}} {{rules}} -- <why this case is safe>`.",
      missingRules:
        "`{{directive}}` turns off every rule. Name the rules and give a reason: `{{directive}} <rule> -- <why this case is safe>`.",
    },
    schema: [],
    type: "suggestion",
  },
};

export default rule;
