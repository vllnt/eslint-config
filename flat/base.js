import eslint from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

import { format } from "./core/format.js";
import { foundation } from "./core/foundation.js";
import { goodPractices } from "./core/good-practices.js";
import { imports } from "./core/imports.js";
import { typescriptConfig } from "./core/typescript.js";
import { unicornConfig } from "./core/unicorn.js";

/**
 * Base preset: ESLint recommended, typescript-eslint `strictTypeChecked` and `stylisticTypeChecked` with type-aware linting, Prettier, import sorting, Unicorn, functional rules and comment checks, every rule at `error`.
 */
export const base = defineConfig(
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
  foundation,
  goodPractices,
  imports,
  format,
  unicornConfig,
  typescriptConfig,
);
