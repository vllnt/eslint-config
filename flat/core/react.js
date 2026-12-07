import cssModulesImport from "eslint-plugin-css-modules";
import jsxA11yImport from "eslint-plugin-jsx-a11y";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";

import { withLegacyContext } from "./compat.js";

// These two plugins ship no types.
const cssModulesPlugin =
  /** @type {{ rules: Record<string, import("eslint").Rule.RuleModule> }} */ (
    cssModulesImport
  );
const jsxA11yPlugin =
  /** @type {import("eslint").ESLint.Plugin & { configs: { recommended: import("eslint").Linter.Config } }} */ (
    jsxA11yImport
  );

export const reactConfig = {
  plugins: {
    "css-modules": withLegacyContext(cssModulesPlugin),
    "jsx-a11y": jsxA11yPlugin,
    react: withLegacyContext(reactPlugin),
    "react-hooks": reactHooksPlugin,
  },
  rules: {
    ...reactPlugin.configs.recommended.rules,
    ...reactPlugin.configs["jsx-runtime"].rules,
    ...jsxA11yPlugin.configs.recommended.rules,
    "jsx-a11y/label-has-associated-control": [
      "error",
      {
        assert: "either",
        depth: 3,
      },
    ],
    "react/boolean-prop-naming": "error",
    "react/button-has-type": "error",
    "react/display-name": "error",
    "react/hook-use-state": "error",
    "react/jsx-child-element-spacing": "error",
    "react/jsx-closing-bracket-location": "error",
    "react/jsx-closing-tag-location": "error",
    "react/jsx-curly-brace-presence": [
      "error",
      { children: "never", propElementValues: "always", props: "never" },
    ],
    "react/jsx-curly-newline": "error",
    "react/jsx-curly-spacing": "error",
    "react/jsx-equals-spacing": "error",
    "react/jsx-handler-names": "error",
    "react/jsx-no-constructed-context-values": "error",
    "react/jsx-no-leaked-render": "error",
    "react/jsx-no-useless-fragment": "error",
    "react/jsx-pascal-case": ["error", { allowNamespace: true, ignore: [] }],
    "react/jsx-props-no-multi-spaces": "error",
    "react/jsx-wrap-multilines": [
      "error",
      {
        arrow: "parens-new-line",
        assignment: "parens-new-line",
        condition: "parens-new-line",
        declaration: "parens-new-line",
        logical: "parens-new-line",
        return: "parens-new-line",
      },
    ],
    "react/no-invalid-html-attribute": "error",
    "react/no-this-in-sfc": "error",
    "react/no-unstable-nested-components": "error",
    "react/prefer-stateless-function": "error",
    "react/prop-types": "off",
    "react/react-in-jsx-scope": "off",
    "react/self-closing-comp": "error",
    "react/style-prop-object": "error",
    "react/void-dom-elements-no-children": "error",
    ...Object.fromEntries(
      Object.entries(reactHooksPlugin.configs["recommended-latest"].rules).map(
        ([rule, config]) => [rule, config === "warn" ? "error" : config],
      ),
    ),
    "css-modules/no-unused-class": "off",
  },
  settings: {
    react: {
      version: "detect",
    },
  },
};
