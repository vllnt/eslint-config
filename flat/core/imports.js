import simpleImportSort from "eslint-plugin-simple-import-sort";

export const imports = {
  plugins: {
    "simple-import-sort": simpleImportSort,
  },
  rules: {
    "@typescript-eslint/consistent-type-imports": [
      "error",
      {
        fixStyle: "inline-type-imports",
        prefer: "type-imports",
      },
    ],
    "no-duplicate-imports": "off",
    "simple-import-sort/exports": "error",
    "simple-import-sort/imports": [
      "error",
      {
        groups: [
          ["^\\u0000"],
          ["^react$", "^node:"],
          ["^[^.]"],

          ["^@/"],
          ["^../"],
          ["^./"],
        ],
      },
    ],
    "sort-imports": "off",
  },
};
