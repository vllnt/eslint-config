import { fixupRule } from "@eslint/compat";

// ESLint 10 removed the rule-context methods that older plugins still call
// (`context.getSourceCode()`, `context.getFilename()`, ...), so their rules
// crash there. `fixupRule` adds the removed methods back; rule results are
// unchanged.
// The rules are replaced in place instead of wrapping the plugin, so the plugin
// object stays the one a project gets from its own import: ESLint rejects two
// different objects registered under the same plugin name.
/**
 * @template {{ rules: Record<string, import("eslint").Rule.RuleModule> }} TPlugin
 * @param {TPlugin} plugin
 * @returns {TPlugin}
 */
export function withLegacyContext(plugin) {
  Object.entries(plugin.rules).forEach(([name, rule]) => {
    plugin.rules[name] = fixupRule(rule);
  });
  return plugin;
}
