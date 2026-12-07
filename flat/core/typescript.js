import { TEST_FILES } from "./good-practices.js";

// `format: null` is how naming-convention skips the format check for a name.
// eslint-disable-next-line unicorn/no-null -- naming-convention takes `null` here, not `undefined`
export const ANY_FORMAT = null;

export const namingConvention = [
  {
    format: ["camelCase"],
    leadingUnderscore: "allow",
    selector: "default",
    trailingUnderscore: "allow",
  },
  {
    format: ["camelCase", "PascalCase"],
    selector: "import",
  },
  {
    format: ["camelCase", "UPPER_CASE"],
    leadingUnderscore: "allow",
    selector: "variable",
    trailingUnderscore: "allow",
  },
  {
    format: ["camelCase"],
    leadingUnderscore: "allow",
    selector: ["variableLike"],
    trailingUnderscore: "allow",
  },
  {
    custom: {
      match: false,
      regex: "^(I|T)[A-Z]",
    },
    format: ["PascalCase"],
    selector: "typeLike",
  },
  {
    format: ["PascalCase"],
    prefix: ["T"],
    selector: "typeParameter",
  },
  {
    format: ["camelCase", "UPPER_CASE"],
    selector: "enumMember",
  },
  {
    filter: {
      match: true,
      regex: "^/",
    },
    format: ANY_FORMAT,
    selector: "objectLiteralProperty",
  },
  // Keys that need quotes (`content-type`, `@type`, `x-default`) come from an
  // external format, so their spelling is not ours to rename.
  {
    format: ANY_FORMAT,
    modifiers: ["requiresQuotes"],
    selector: ["objectLiteralProperty", "typeProperty"],
  },
];

// Exported so an override of `no-restricted-syntax` (convexNode) keeps them:
// ESLint replaces a rule's options instead of merging them.
export const restrictedSyntax = [
  {
    message: "Prefer union type",
    selector: "TSEnumDeclaration",
  },
  {
    message:
      "Use optional properties instead of unions with `undefined` (e.g. `email?: string`).",
    selector:
      "TSPropertySignature[optional=false] > TSTypeAnnotation > TSUnionType > TSUndefinedKeyword",
  },
];

export const typescriptConfig = {
  rules: {
    "@typescript-eslint/array-type": "error",
    "@typescript-eslint/ban-ts-comment": [
      "error",
      { "ts-ignore": "allow-with-description" },
    ],
    "@typescript-eslint/consistent-generic-constructors": "error",
    "@typescript-eslint/consistent-indexed-object-style": "error",
    "@typescript-eslint/consistent-type-definitions": ["error", "type"],
    "@typescript-eslint/dot-notation": "error",
    "@typescript-eslint/explicit-function-return-type": "off",
    "@typescript-eslint/explicit-module-boundary-types": "off",
    "@typescript-eslint/naming-convention": ["error", ...namingConvention],
    "@typescript-eslint/no-base-to-string": "off",
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/no-extraneous-class": "off",
    "@typescript-eslint/no-import-type-side-effects": "error",
    "@typescript-eslint/no-unnecessary-condition": "off",
    "@typescript-eslint/no-unnecessary-type-assertion": "error",
    "@typescript-eslint/no-unsafe-assignment": "off",
    // New in typescript-eslint 8.73.0 `strictTypeChecked`; turning it on would break consumers (#31).
    "@typescript-eslint/no-unsafe-class-instance-assignment": "off",
    "@typescript-eslint/no-unused-vars": [
      "error",
      { argsIgnorePattern: "^_", ignoreRestSiblings: true },
    ],
    "@typescript-eslint/prefer-nullish-coalescing": "off",
    "@typescript-eslint/prefer-optional-chain": "error",
    "@typescript-eslint/prefer-readonly": "error",
    "@typescript-eslint/require-await": "error",
    // `strictTypeChecked` options, plus numbers, whose text form is always
    // readable. Nullish values, objects, booleans and `any` stay banned.
    "@typescript-eslint/restrict-template-expressions": [
      "error",
      {
        allowAny: false,
        allowBoolean: false,
        allowNever: false,
        allowNullish: false,
        allowNumber: true,
        allowRegExp: false,
      },
    ],
    "@typescript-eslint/switch-exhaustiveness-check": "error",
    "@typescript-eslint/unbound-method": "off",
    "no-restricted-syntax": ["error", ...restrictedSyntax],
    "no-unused-vars": "off",
    "require-await": "off",
  },
};

// `.jsx` components get the same overrides as `.tsx` ones (react and nextjs only).
export const typescriptTsx = {
  files: ["**/*.tsx", "**/*.jsx"],
  rules: {
    "@typescript-eslint/naming-convention": [
      "error",
      {
        format: ["camelCase", "PascalCase"],
        leadingUnderscore: "allow",
        selector: ["function"],
        trailingUnderscore: "allow",
      },
    ],
    "@typescript-eslint/no-misused-promises": "off",
    "@typescript-eslint/require-await": "off",
  },
};

// A PascalCase function in a `.tsx` file is a React component. Unlike
// `typescriptTsx`, every other name keeps the full naming rule (nodejs and
// convexNode).
export const typescriptTsxComponents = {
  files: ["**/*.tsx"],
  rules: {
    "@typescript-eslint/naming-convention": [
      "error",
      ...namingConvention,
      {
        format: ["camelCase", "PascalCase"],
        leadingUnderscore: "allow",
        selector: "function",
        trailingUnderscore: "allow",
      },
    ],
  },
};

export const typescriptTest = {
  files: TEST_FILES,
  rules: {
    "@typescript-eslint/no-unsafe-member-access": "off",
  },
};

export const typescriptDecorator = {
  files: ["**/*.decorator.ts"],
  rules: {
    "@typescript-eslint/naming-convention": [
      "error",
      {
        format: ["camelCase", "PascalCase"],
        selector: ["function"],
      },
    ],
  },
};
