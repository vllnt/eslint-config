import vllntPlugin from "../vllnt-plugin.js";

// On in every language preset: no disable comment without named rules and a
// reason, no disable comment or inline config that does nothing, and no
// tsconfig that turns off a @vllnt/typescript checking flag.
export const foundation = {
  linterOptions: {
    reportUnusedDisableDirectives: "error",
    reportUnusedInlineConfigs: "error",
  },
  plugins: {
    vllnt: vllntPlugin,
  },
  rules: {
    "vllnt/foundation-tsconfig": "error",
    "vllnt/require-disable-reason": "error",
  },
};
