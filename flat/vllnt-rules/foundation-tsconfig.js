/**
 * Rule: foundation-tsconfig
 * Reports every type-checking flag of the @vllnt/typescript base tsconfig that
 * the linted program turns off. It reads the compiler options of the program
 * typescript-eslint built, so it runs only with type information, and it
 * reports once per program, on the first file linted with it.
 */

import { relative } from "node:path";

// The checking flags `base.json` of @vllnt/typescript 3.0.1 turns on (read from
// the published tarball). The rest of that file sets module and output options,
// not checks: `skipLibCheck` (off checks more), `esModuleInterop`,
// `resolveJsonModule`, `stableTypeOrdering`, `libReplacement` and `types`.
// `strict` also turns on the flags in STRICT_FAMILY; a tsconfig can turn one of
// them off again while it keeps `strict`.

// TypeScript 6 turns these on when the tsconfig does not set them.
const ON_UNLESS_FALSE = [
  "forceConsistentCasingInFileNames",
  "noUncheckedSideEffectImports",
  "strict",
];
const STRICT_FAMILY = [
  "alwaysStrict",
  "noImplicitAny",
  "noImplicitThis",
  "strictBindCallApply",
  "strictBuiltinIteratorReturn",
  "strictFunctionTypes",
  "strictNullChecks",
  "strictPropertyInitialization",
  "useUnknownInCatchVariables",
];
// TypeScript 6 leaves these off unless the tsconfig turns them on.
const OFF_UNLESS_TRUE = [
  "exactOptionalPropertyTypes",
  "isolatedModules",
  "noFallthroughCasesInSwitch",
  "noImplicitOverride",
  "noImplicitReturns",
  "noUncheckedIndexedAccess",
];

// The first file linted with each program. Later runs in the same process (an
// editor, or a test suite) reuse the program, so that file reports again.
/** @type {WeakMap<object, string>} */
const reportingFile = new WeakMap();

/**
 * @param {Record<string, unknown>} options
 * @returns {string[]}
 */
export function flagsTurnedOff(options) {
  /** @param {string} flag */
  const isTrue = (flag) =>
    options[flag] === true ||
    // `verbatimModuleSyntax` implies `isolatedModules`.
    (flag === "isolatedModules" && options.verbatimModuleSyntax === true);
  return [
    ...ON_UNLESS_FALSE.filter((flag) => options[flag] === false),
    // With `strict: false` the whole family is off; `strict` is reported once.
    ...STRICT_FAMILY.filter((flag) => options[flag] === false),
    ...OFF_UNLESS_TRUE.filter((flag) => !isTrue(flag)),
  ].sort();
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  create(context) {
    // typescript-eslint sets `program` only when it has type information.
    const services =
      /** @type {{ program?: import("typescript").Program | null } | undefined} */ (
        context.sourceCode.parserServices
      );
    const program = services?.program;
    if (!program) return {};
    if (!reportingFile.has(program))
      reportingFile.set(program, context.filename);
    if (reportingFile.get(program) !== context.filename) return {};

    /** @type {Record<string, unknown>} */
    const options = program.getCompilerOptions();
    const configFile = options.configFilePath;
    const tsconfig =
      typeof configFile === "string"
        ? `\`${relative(context.cwd, configFile).replaceAll("\\", "/")}\``
        : "the TypeScript program";

    return {
      Program() {
        flagsTurnedOff(options).forEach((flag) => {
          context.report({
            data: { flag, tsconfig },
            // Column -1 puts the report before any comment, so an inline
            // disable comment in the file that happens to be linted first
            // cannot hide it; turn the rule off in the config instead.
            loc: { column: -1, line: 1 },
            messageId: "flagOff",
          });
        });
      },
    };
  },

  meta: {
    docs: {
      description:
        "Report the type-checking flags of the @vllnt/typescript base tsconfig that the TypeScript program turns off",
    },
    messages: {
      flagOff:
        "`{{flag}}` is off in {{tsconfig}}, but @vllnt/typescript base turns it on. Extend @vllnt/typescript without turning it off, then fix what TypeScript reports.",
    },
    schema: [],
    type: "problem",
  },
};

export default rule;
