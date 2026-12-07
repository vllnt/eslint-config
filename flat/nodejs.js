import eslint from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

import { format } from "./core/format.js";
import { foundation } from "./core/foundation.js";
import { goodPractices, goodPracticesTest } from "./core/good-practices.js";
import { imports } from "./core/imports.js";
import {
  typescriptConfig,
  typescriptDecorator,
  typescriptTest,
  typescriptTsxComponents,
} from "./core/typescript.js";
import { unicornConfig, unicornFilename } from "./core/unicorn.js";

/**
 * Node.js preset: everything in `base` plus overrides for test files, `*.decorator.ts` naming, PascalCase component functions in `*.tsx` and `unicorn/filename-case` (off for `*.tsx`, `*.animations.ts`, `*.settings.ts`, `*.stories.ts` and `*.types.ts`).
 */
export const nodejs = defineConfig(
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
  goodPracticesTest,
  imports,
  format,
  unicornConfig,
  unicornFilename,
  typescriptConfig,
  typescriptTsxComponents,
  typescriptTest,
  typescriptDecorator,
);

export default nodejs;
