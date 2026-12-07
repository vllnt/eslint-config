import perfectionistPlugin from "eslint-plugin-perfectionist";
import prettierPlugin from "eslint-plugin-prettier";

export const format = {
  plugins: {
    perfectionist: perfectionistPlugin,
    prettier: prettierPlugin,
  },
  rules: {
    "perfectionist/sort-array-includes": ["error", { type: "natural" }],
    "perfectionist/sort-enums": ["error", { type: "natural" }],
    "perfectionist/sort-interfaces": ["error", { type: "natural" }],
    "perfectionist/sort-jsx-props": ["error", { type: "natural" }],
    "perfectionist/sort-maps": ["error", { type: "natural" }],
    "perfectionist/sort-named-exports": ["error", { type: "natural" }],
    "perfectionist/sort-object-types": ["error", { type: "natural" }],
    "perfectionist/sort-objects": ["error", { type: "natural" }],
    "perfectionist/sort-union-types": ["error", { type: "natural" }],
    "prettier/prettier": "error",
  },
};
