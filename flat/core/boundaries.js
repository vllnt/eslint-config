import boundariesImport from "eslint-plugin-boundaries";

// The plugin is CommonJS, and its types describe its default export as the
// module namespace an ES module import gets, so they miss `configs`.
const boundariesPlugin =
  /** @type {import("eslint").ESLint.Plugin & { configs: { recommended: import("eslint").Linter.Config } }} */ (
    /** @type {unknown} */ (boundariesImport)
  );

export const boundariesConfig = {
  plugins: {
    boundaries: boundariesPlugin,
  },
  rules: {
    ...boundariesPlugin.configs.recommended.rules,
  },
  settings: {
    ...boundariesPlugin.configs.recommended.settings,
  },
};
