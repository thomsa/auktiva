import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

/*
 * The Season Never Rewrites the Sheet Rule (seasonal-theming "Season never
 * rewrites the sheet"): the Christmas layer may recolour the action colour,
 * the desk, the deep desk and the ruled line, and in dark mode also the
 * sheet and the hairline. Every other theme token keeps its year-round
 * value: the bid ink, the red marker, the closed navy, the status colours,
 * the base ink and daisyUI's other slots.
 *
 * Theme tokens are daisyUI's `--color-*` slots and the bid-sheet tokens
 * from theme.css. Season-only custom properties (`--season-*`) and
 * element-local component variables (`--btn-*`, `--badge-*`,
 * `--tw-gradient-*`, the garland's `--c`, `--d` and so on) are not theme
 * tokens.
 */

/** Theme tokens the season may declare in light and dark. */
const ALLOWED_TOKENS = [
  "--color-primary",
  "--color-primary-content",
  "--color-base-200",
  "--color-base-300",
  "--rule",
];

/** Theme tokens the season may declare in dark only. */
const ALLOWED_DARK_ONLY_TOKENS = ["--color-base-100", "--hair"];

/** Tokens that must never change, named in the spec. */
const PROTECTED_TOKENS = [
  "--pen",
  "--pen-hover",
  "--pen-wash",
  "--marker",
  "--closed",
  "--win-wash",
  "--outbid-wash",
  "--color-success",
  "--color-warning",
  "--color-error",
];

/** The bid-sheet tokens theme.css declares beside daisyUI's slots. */
const BID_SHEET_TOKENS = [
  "--pen",
  "--pen-hover",
  "--pen-wash",
  "--marker",
  "--rule",
  "--hair",
  "--win-wash",
  "--outbid-wash",
  "--closed",
  "--lift",
  "--lift-hover",
  "--ease",
  "--font-sans",
];

const DAISY_SHAPE_TOKENS = /^--(radius|size)-|^--(border|depth|noise)$/;

function isThemeToken(property: string) {
  return (
    property.startsWith("--color-") ||
    BID_SHEET_TOKENS.includes(property) ||
    DAISY_SHAPE_TOKENS.test(property)
  );
}

const CSS_PATH = path.join(process.cwd(), "src/styles/christmas.css");

interface Rule {
  /** The rule's selector. */
  selector: string;
  /** The at-rule preludes around it, outermost first. */
  context: string[];
  body: string;
}

/** Innermost style rules with the at-rules (such as `@media`) around them. */
function parseRules(css: string): Rule[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: Rule[] = [];
  const stack: string[] = [];
  let buffer = "";
  for (const char of source) {
    if (char === "{") {
      stack.push(buffer.trim());
      buffer = "";
    } else if (char === "}") {
      const prelude = stack.pop() ?? "";
      if (buffer.trim() && !prelude.startsWith("@")) {
        rules.push({
          selector: prelude,
          context: stack.filter((entry) => entry.startsWith("@")),
          body: buffer,
        });
      }
      buffer = "";
    } else {
      buffer += char;
    }
  }
  return rules;
}

function declaredProperties(body: string): string[] {
  return body
    .split(";")
    .map((declaration) => declaration.split(":")[0]?.trim() ?? "")
    .filter(Boolean);
}

function isSeasonal(rule: Rule) {
  return rule.selector.includes("data-season");
}

function isDark(rule: Rule) {
  return (
    rule.selector.includes('data-theme="dark"') ||
    rule.context.some((at) => /prefers-color-scheme:\s*dark/.test(at))
  );
}

/** Every theme token a seasonal rule declares outside the allowlist. */
function disallowedDeclarations(css: string): string[] {
  return parseRules(css)
    .filter(isSeasonal)
    .flatMap((rule) =>
      declaredProperties(rule.body)
        .filter(isThemeToken)
        .filter(
          (property) =>
            !ALLOWED_TOKENS.includes(property) &&
            !(isDark(rule) && ALLOWED_DARK_ONLY_TOKENS.includes(property)),
        )
        .map((property) => `${rule.selector}: ${property}`),
    );
}

/** Every protected token declared anywhere, as "selector: prop". */
function protectedDeclarations(css: string): string[] {
  return parseRules(css).flatMap((rule) =>
    declaredProperties(rule.body)
      .filter((property) => PROTECTED_TOKENS.includes(property))
      .map((property) => `${rule.selector}: ${property}`),
  );
}

const css = readFileSync(CSS_PATH, "utf8");

test("seasonal rules declare only the theme tokens the spec allows", () => {
  assert.deepEqual(disallowedDeclarations(css), []);
});

test("no rule in christmas.css declares a protected token at all", () => {
  assert.deepEqual(protectedDeclarations(css), []);
});

test("the season recolours the action colour in light and dark", () => {
  const rules = parseRules(css).filter(isSeasonal);
  const light = rules.find(
    (rule) =>
      rule.selector === ':root[data-season="christmas"]' &&
      rule.context.length === 0,
  );
  const dark = rules.find(
    (rule) =>
      rule.selector === ':root[data-season="christmas"][data-theme="dark"]',
  );
  const fallback = rules.find(
    (rule) =>
      rule.selector === ':root[data-season="christmas"]:not([data-theme])' &&
      isDark(rule),
  );
  assert.ok(light, "light season token block");
  assert.ok(dark, "dark season token block");
  assert.ok(fallback, "dark season fallback before data-theme is set");
  assert.match(light.body, /--color-primary:\s*#a51d36/);
  assert.match(dark.body, /--color-primary:\s*#9c2038/);
  assert.match(fallback.body, /--color-primary:\s*#9c2038/);
  assert.match(fallback.body, /--color-base-200:\s*#0a1712/);
});

test("the checker catches tokens outside the allowlist", () => {
  const sample = `
    :root[data-season="christmas"] {
      --color-primary: #a51d36;
      --season-pine: green;
      --pen: red;
      --color-info: red;
      --color-base-100: #fff;
    }
    :root[data-season="christmas"][data-theme="dark"] {
      --color-base-100: #000;
      --hair: rgb(0 0 0 / 0.1);
      --color-base-content: #fff;
    }
    @media (prefers-color-scheme: dark) {
      :root[data-season="christmas"]:not([data-theme]) {
        --hair: rgb(0 0 0 / 0.1);
        --color-secondary: red;
      }
      html[data-season="christmas"] .x { --color-error: red; --btn-color: red; }
    }
  `;
  assert.deepEqual(disallowedDeclarations(sample), [
    ':root[data-season="christmas"]: --pen',
    ':root[data-season="christmas"]: --color-info',
    ':root[data-season="christmas"]: --color-base-100',
    ':root[data-season="christmas"][data-theme="dark"]: --color-base-content',
    ':root[data-season="christmas"]:not([data-theme]): --color-secondary',
    'html[data-season="christmas"] .x: --color-error',
  ]);
  assert.deepEqual(protectedDeclarations(sample), [
    ':root[data-season="christmas"]: --pen',
    'html[data-season="christmas"] .x: --color-error',
  ]);
});
