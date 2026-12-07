import eslint from "@eslint/js";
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
  typescriptConfig,
  typescriptDecorator,
  typescriptTest,
  typescriptTsx,
} from "./core/typescript.js";
import { unicornConfig, unicornFilename, unicornTsx } from "./core/unicorn.js";

/**
 * React preset: everything in `base` plus eslint-plugin-react, react-hooks and jsx-a11y, with overrides for `.tsx` and `.jsx`, test files, `*.decorator.ts` naming and `unicorn/filename-case`.
 */
export const react = defineConfig(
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
);

export default react;
