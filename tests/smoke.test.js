// @ts-check
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { builtinRules, ESLint } from "./eslint.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FLAT_DIR = join(__dirname, "..", "flat");

const PRESETS = [
  { subpath: ".", name: "base" },
  { subpath: "./nextjs", name: "nextjs" },
  { subpath: "./nodejs", name: "nodejs" },
  { subpath: "./react", name: "react" },
  { subpath: "./convex", name: "convex" },
  { subpath: "./convex-node", name: "convexNode" },
  { subpath: "./turbo", name: "turbo" },
  { subpath: "./boundaries", name: "boundaries" },
  { subpath: "./playwright", name: "playwright", overlay: true },
  { subpath: "./ignores", name: "ignores" },
];

describe("exports: all presets resolve as non-empty arrays", () => {
  for (const { subpath, name } of PRESETS) {
    it(`${subpath} → "${name}"`, async () => {
      const file = subpath === "." ? "index" : subpath.slice(2);
      const mod = await import(`../flat/${file}.js`);
      assert.ok(mod[name], `missing named export "${name}"`);
      assert.ok(Array.isArray(mod[name]), `"${name}" is not an array`);
      assert.ok(mod[name].length > 0, `"${name}" is empty`);
    });
  }
});

describe("exports: default exports match named exports", () => {
  for (const { subpath, name } of PRESETS) {
    if (subpath === ".") continue;
    it(`${subpath} default === ${name}`, async () => {
      const file = subpath.slice(2);
      const mod = await import(`../flat/${file}.js`);
      assert.equal(
        mod.default,
        mod[name],
        `default export !== named export "${name}"`,
      );
    });
  }
});

describe("exports: barrel re-exports all presets", () => {
  it(`index.js has all ${PRESETS.length} exports`, async () => {
    /** @type {Record<string, unknown>} */
    const mod = await import("../flat/index.js");
    for (const { name } of PRESETS) {
      assert.ok(mod[name], `missing "${name}" from barrel`);
    }
  });
});

describe("config shape: each preset entry is a valid config object", () => {
  for (const { subpath, name } of PRESETS) {
    it(`${subpath} entries are objects`, async () => {
      const file = subpath === "." ? "index" : subpath.slice(2);
      const mod = await import(`../flat/${file}.js`);
      for (const entry of mod[name]) {
        assert.equal(
          typeof entry,
          "object",
          `entry in "${name}" is not an object`,
        );
        assert.ok(entry !== null, `entry in "${name}" is null`);
      }
    });
  }
});

describe("config shape: presets with rules have valid rule values", () => {
  const VALID_SEVERITIES = ["off", "warn", "error", 0, 1, 2];

  for (const { subpath, name } of PRESETS) {
    it(`${subpath} rule severities are valid`, async () => {
      const file = subpath === "." ? "index" : subpath.slice(2);
      const mod = await import(`../flat/${file}.js`);
      for (const entry of mod[name]) {
        if (!entry.rules) continue;
        for (const [rule, value] of Object.entries(entry.rules)) {
          const severity = Array.isArray(value) ? value[0] : value;
          assert.ok(
            VALID_SEVERITIES.includes(severity),
            `"${rule}" has invalid severity: ${JSON.stringify(severity)}`,
          );
        }
      }
    });
  }
});

describe("config shape: no shipped rule is set to warn", () => {
  // AGENTS.md: all rules enforce "error". Walk every package.json export (the barrel
  // and each subpath), so a new export is covered without editing PRESETS.
  /** @type {{ exports: Record<string, string> }} */
  const pkg = JSON.parse(
    readFileSync(join(__dirname, "..", "package.json"), "utf8"),
  );

  for (const [subpath, target] of Object.entries(pkg.exports)) {
    if (!target.endsWith(".js")) continue;
    it(`${subpath} sets no rule to "warn"`, async () => {
      /** @type {Record<string, any>} */
      const mod = await import(`../${target}`);
      const found = [];
      const configs = Object.entries(mod).filter(
        ([name, config], _, all) =>
          Array.isArray(config) &&
          !(name === "default" && all.some(([n, c]) => n !== name && c === config)),
      );
      for (const [name, config] of configs) {
        for (const entry of config.flat(Infinity)) {
          for (const [rule, value] of Object.entries(entry?.rules ?? {})) {
            const severity = Array.isArray(value) ? value[0] : value;
            if (severity === "warn" || severity === 1) {
              found.push(
                `${name}: "${rule}" is ${JSON.stringify(severity)}; AGENTS.md requires "error" (or "off")`,
              );
            }
          }
        }
      }
      assert.deepEqual(found, []);
    });
  }
});

describe("config shape: plugin entries register plugin objects", () => {
  for (const { subpath, name } of PRESETS) {
    it(`${subpath} plugins are objects with rules`, async () => {
      const file = subpath === "." ? "index" : subpath.slice(2);
      const mod = await import(`../flat/${file}.js`);
      for (const entry of mod[name]) {
        if (!entry.plugins) continue;
        for (const [pluginName, plugin] of Object.entries(entry.plugins)) {
          assert.equal(
            typeof plugin,
            "object",
            `plugin "${pluginName}" is not an object`,
          );
          assert.ok(plugin !== null, `plugin "${pluginName}" is null`);
          assert.ok(
            plugin.rules || plugin.configs,
            `plugin "${pluginName}" has no rules or configs`,
          );
        }
      }
    });
  }
});

describe("TypeScript 6/7 compatibility", () => {
  it("runs type-aware linting through the TypeScript 6 JavaScript API", async () => {
    const eslint = new ESLint({
      cwd: join(__dirname, ".."),
      overrideConfigFile: true,
      overrideConfig: (await import("../flat/base.js")).base,
    });
    const [result] = await eslint.lintFiles(["tests/fixtures/typed.ts"]);

    assert.ok(result);
    assert.equal(result.fatalErrorCount, 0);
    assert.ok(
      result.messages.some(
        ({ ruleId }) => ruleId === "@typescript-eslint/no-floating-promises",
      ),
      "type-aware no-floating-promises rule did not run",
    );
  });

  it("exposes TypeScript 7 as tsc and TypeScript 6 as tsc6", () => {
    const bin = join(__dirname, "..", "node_modules", ".bin");
    const tsc = execFileSync(join(bin, "tsc"), ["--version"], {
      encoding: "utf8",
    });
    const tsc6 = execFileSync(join(bin, "tsc6"), ["--version"], {
      encoding: "utf8",
    });

    assert.match(tsc, /Version 7\.0\.2/);
    assert.match(tsc6, /Version 6\.0\./);
  });
});

describe("hygiene: no leaked internal references", () => {
  it("no @bntvllnt/ references in shipped files", () => {
    const files = collectFiles(FLAT_DIR);
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      assert.ok(!content.includes("@bntvllnt/"), `found @bntvllnt/ in ${file}`);
    }
  });

  it('no "private" in package.json', () => {
    const pkg = JSON.parse(
      readFileSync(join(__dirname, "..", "package.json"), "utf8"),
    );
    assert.equal(
      pkg.private,
      undefined,
      'package.json still has "private" field',
    );
  });
});

describe("package.json: required fields", () => {
  /** @type {any} */
  let pkg;

  it("loads package.json", () => {
    pkg = JSON.parse(
      readFileSync(join(__dirname, "..", "package.json"), "utf8"),
    );
  });

  it("has name, version, license", () => {
    assert.ok(pkg.name, "missing name");
    assert.ok(pkg.version, "missing version");
    assert.ok(pkg.license, "missing license");
  });

  it("has exports for all presets", () => {
    const expected = [
      ".",
      "./nextjs",
      "./nodejs",
      "./react",
      "./convex",
      "./convex-node",
      "./turbo",
      "./boundaries",
      "./playwright",
      "./ignores",
    ];
    for (const exp of expected) {
      assert.ok(pkg.exports[exp], `missing export "${exp}"`);
    }
  });

  it("has peer dependencies", () => {
    assert.ok(pkg.peerDependencies.eslint, "missing eslint peer");
    assert.ok(pkg.peerDependencies.prettier, "missing prettier peer");
  });

  it("has files field", () => {
    assert.ok(pkg.files, "missing files field");
    assert.ok(pkg.files.includes("flat"), 'files does not include "flat"');
  });

  it("has repository", () => {
    assert.ok(pkg.repository, "missing repository");
  });
});

/** @param {string} dir @returns {string[]} */
function collectFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) results.push(...collectFiles(full));
    else if (entry.name.endsWith(".js")) results.push(full);
  }
  return results;
}

describe("rules: every configured rule id resolves to a registered rule", () => {
  // An unknown rule id makes ESLint throw "Definition for rule ... not found" in consumers.
  for (const { subpath, name, overlay } of PRESETS) {
    it(`${subpath} rule ids resolve`, async () => {
      const file = subpath === "." ? "index" : subpath.slice(2);
      const mod = await import(`../flat/${file}.js`);
      // An overlay only adjusts rules that the language preset it follows registers.
      const registered = overlay
        ? [...(await import("../flat/base.js")).base, ...mod[name]]
        : mod[name];
      /** @type {Record<string, any>} */
      const plugins = {};
      for (const entry of registered) Object.assign(plugins, entry.plugins);
      const unresolved = [];
      for (const entry of mod[name]) {
        for (const id of Object.keys(entry.rules ?? {})) {
          const owner = Object.keys(plugins)
            .filter((key) => id.startsWith(`${key}/`))
            .sort((a, b) => b.length - a.length)[0];
          const found = owner
            ? plugins[owner].rules?.[id.slice(owner.length + 1)]
            : builtinRules.has(id);
          if (!found) unresolved.push(id);
        }
      }
      assert.deepEqual(unresolved, []);
    });
  }
});

describe("types: every preset type-checks for TypeScript consumers", () => {
  it("strict nodenext consumer importing every subpath compiles", () => {
    const tsc = join(__dirname, "..", "node_modules", ".bin", "tsc");
    const project = join(__dirname, "fixtures", "types", "tsconfig.json");
    execFileSync(tsc, ["-p", project], { encoding: "utf8", stdio: "pipe" });
  });
});

describe("types: type check covers every test file and script", () => {
  // tsconfig.json keeps checkJs off, so a file in its include list is only
  // type-checked when it opts in with `// @ts-check` on its first line.
  const root = join(__dirname, "..");
  const source = readFileSync(join(root, "tsconfig.json"), "utf8");
  /** @type {{ include: string[] }} */
  const tsconfig = JSON.parse(source.replaceAll(/^\s*\/\/.*$/gm, ""));

  it("every file matched by tsconfig.json include starts with // @ts-check", () => {
    const files = tsconfig.include.flatMap((pattern) => {
      const match = /^([\w./-]+)\/\*(\.\w+)$/.exec(pattern);
      assert.ok(match, `tsconfig.json include "${pattern}": this test only reads "dir/*.ext" patterns`);
      const [, dir, extension] = match;
      return readdirSync(join(root, dir))
        .filter((name) => name.endsWith(extension))
        .map((name) => `${dir}/${name}`);
    });
    assert.ok(files.length > 0, "tsconfig.json include matches no files");
    const unchecked = files.filter(
      (file) => readFileSync(join(root, file), "utf8").split("\n")[0] !== "// @ts-check",
    );
    assert.deepEqual(
      unchecked,
      [],
      `not type-checked: ${unchecked.join(", ")}; add \`// @ts-check\` as the first line`,
    );
  });
});
