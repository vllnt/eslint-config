import eslint from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

import { format } from "./core/format.js";
import { foundation } from "./core/foundation.js";
import {
  goodPractices,
  goodPracticesTest,
  goodPracticesTsx,
} from "./core/good-practices.js";
import { imports } from "./core/imports.js";
import { reactConfig } from "./core/react.js";
import {
  ANY_FORMAT,
  namingConvention,
  typescriptConfig,
  typescriptDecorator,
  typescriptTest,
  typescriptTsx,
} from "./core/typescript.js";
import { unicornConfig, unicornFilename, unicornTsx } from "./core/unicorn.js";

// The methods Next.js 16 accepts as route handler exports (route.md).
const HTTP_METHODS = [
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
];
const httpMethodPattern = HTTP_METHODS.join("|");
// `generateStaticParams` is the one other function a route file may export;
// the segment config exports (`dynamic`, `revalidate`, `runtime`, ...) are
// camelCase constants, so the base naming rule already accepts them.
const routeFunctionPattern = [...HTTP_METHODS, "generateStaticParams"].join(
  "|",
);
const routeExportMessage = `Only the HTTP method handlers (${HTTP_METHODS.join(", ")}) and generateStaticParams may be exported as functions from route.ts`;

/**
 * Next.js preset: everything in `react` plus @next/eslint-plugin-next (recommended and core web vitals at `error`), App Router route handler names and Next.js build output ignores.
 */
export const nextjs = defineConfig(
  {
    // Next.js build output and generated files: the defaults of `eslint-config-next`.
    // Generic names match only at the config root so a source folder called
    // `build` or `out` deeper in the tree stays linted.
    ignores: ["**/.next/**", "**/next-env.d.ts", "build/**", "out/**"],
  },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  },
  {
    plugins: {
      "@next/next": nextPlugin,
    },
    rules: {
      ...Object.fromEntries(
        Object.entries({
          ...nextPlugin.configs.recommended.rules,
          ...nextPlugin.configs["core-web-vitals"].rules,
        }).map(([rule, config]) => [
          rule,
          config === "warn" ? "error" : config,
        ]),
      ),
    },
  },
  foundation,
  goodPractices,
  goodPracticesTsx,
  goodPracticesTest,
  imports,
  format,
  unicornConfig,
  unicornTsx,
  unicornFilename,
  typescriptConfig,
  typescriptTsx,
  typescriptTest,
  typescriptDecorator,
  reactConfig,
  {
    files: [
      "**/app/**/page.{js,jsx,ts,tsx}",
      "**/app/**/layout.{js,jsx,ts,tsx}",
    ],
    rules: {
      "max-lines-per-function": "off",
    },
  },
  {
    // Route handlers are named after the HTTP method, so accept those exported
    // function names and no others; every other name keeps the base convention.
    // Not `.tsx`: `typescriptTsx` already accepts PascalCase functions there
    // (so `GET` passes), and a rule here would replace it, not add to it.
    files: ["**/app/**/route.{js,jsx,ts}"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...namingConvention,
        {
          filter: { match: true, regex: `^(${httpMethodPattern})$` },
          format: ANY_FORMAT,
          modifiers: ["exported"],
          selector: "function",
        },
      ],
    },
  },
  {
    files: ["**/app/api/**/route.{js,jsx,ts,tsx}"],
    rules: {
      "@typescript-eslint/naming-convention": "off",
      "no-restricted-syntax": [
        "error",
        {
          message: routeExportMessage,
          selector: `ExportNamedDeclaration > FunctionDeclaration:not([id.name=/^(${routeFunctionPattern})$/])`,
        },
        {
          message: routeExportMessage,
          selector: `ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type=/^(ArrowFunctionExpression|FunctionExpression)$/]:not([id.name=/^(${routeFunctionPattern})$/])`,
        },
      ],
    },
  },
);

export default nextjs;
