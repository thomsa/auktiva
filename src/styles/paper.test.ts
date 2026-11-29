import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

interface Rule {
  selector: string;
  context: string[];
  body: string;
}

const BACKGROUND_PROPERTY = /^background(-color|-image)?$|^background-/;
const HIGHLIGHT_CLASS = /\.(ticket-glow|flash)(?![\w-])/;
const TICKET_CLASS = /\.ticket(--[\w-]+)?(?![\w-])/;
const PAPER_CLASS = /\.paper(?![\w-])/;
const PAPER_COLOUR_TOKENS = [
  "--paper",
  "--color-base-100",
  "--color-base-content",
];

function readStyles(file: string) {
  return readFileSync(path.join(process.cwd(), "src/styles", file), "utf8");
}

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

function declarations(body: string): Array<[string, string]> {
  return body
    .split(";")
    .map((declaration) => {
      const separator = declaration.indexOf(":");
      return [
        declaration.slice(0, separator).trim(),
        declaration.slice(separator + 1).trim(),
      ] as [string, string];
    })
    .filter(([property]) => Boolean(property));
}

function backgroundProperties(rule: Rule): string[] {
  return declarations(rule.body)
    .map(([property]) => property)
    .filter((property) => BACKGROUND_PROPERTY.test(property));
}

function splitOutsideParentheses(
  selector: string,
  separator: RegExp,
): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of selector) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (depth === 0 && separator.test(char)) {
      parts.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  parts.push(current.trim());
  return parts.filter(Boolean);
}

function splitSelectorList(selector: string): string[] {
  return splitOutsideParentheses(selector, /,/);
}

function subjectCompound(selector: string): string {
  const compounds = splitOutsideParentheses(selector, /[\s>+~]/);
  return compounds[compounds.length - 1] ?? "";
}

function targetsElementItself(selector: string, className: RegExp) {
  return splitSelectorList(selector).some((part) => {
    const subject = subjectCompound(part);
    return className.test(subject) && !subject.includes("::");
  });
}

function keyframeRules(rules: Rule[], name: string): Rule[] {
  return rules.filter((rule) =>
    rule.context.some((at) => at.replace(/\s+/g, " ") === `@keyframes ${name}`),
  );
}

function animationNames(rule: Rule): string[] {
  return declarations(rule.body)
    .filter(
      ([property]) => property === "animation" || property === "animation-name",
    )
    .flatMap(([, value]) =>
      value.split(",").map((entry) => entry.trim().split(/\s+/)[0] ?? ""),
    )
    .filter(Boolean);
}

function highlightViolations(css: string): string[] {
  const rules = parseRules(css);
  const highlightRules = rules.filter((rule) =>
    HIGHLIGHT_CLASS.test(rule.selector),
  );
  const ownBackgrounds = highlightRules.flatMap((rule) =>
    backgroundProperties(rule).map(
      (property) => `${rule.selector}: ${property}`,
    ),
  );
  const keyframeBackgrounds = highlightRules
    .flatMap(animationNames)
    .flatMap((name) =>
      keyframeRules(rules, name).flatMap((step) =>
        backgroundProperties(step).map(
          (property) => `@keyframes ${name} ${step.selector}: ${property}`,
        ),
      ),
    );
  return [...ownBackgrounds, ...keyframeBackgrounds];
}

function ticketBackgroundViolations(css: string): string[] {
  return parseRules(css)
    .filter((rule) => targetsElementItself(rule.selector, TICKET_CLASS))
    .flatMap((rule) =>
      backgroundProperties(rule).map(
        (property) => `${rule.selector}: ${property}`,
      ),
    );
}

function isThemeOrSeasonScoped(rule: Rule) {
  return (
    /data-theme|data-season/.test(rule.selector) ||
    rule.context.some((at) => /prefers-color-scheme/.test(at))
  );
}

function paperRecolourViolations(css: string): string[] {
  return parseRules(css)
    .filter(isThemeOrSeasonScoped)
    .filter((rule) => targetsElementItself(rule.selector, PAPER_CLASS))
    .flatMap((rule) =>
      declarations(rule.body)
        .map(([property]) => property)
        .filter(
          (property) =>
            BACKGROUND_PROPERTY.test(property) ||
            PAPER_COLOUR_TOKENS.includes(property),
        )
        .map((property) => `${rule.selector}: ${property}`),
    );
}

const paperCss = readStyles("paper.css");
const christmasCss = readStyles("christmas.css");
const stylesheets = [paperCss, christmasCss];

test("the new-bid highlight and its keyframes never declare a background", () => {
  assert.deepEqual(stylesheets.flatMap(highlightViolations), []);
});

test("the new-bid highlight fades only its opacity", () => {
  const rules = parseRules(paperCss);
  const glow = rules.find((rule) => rule.selector === ".ticket-glow");
  assert.ok(glow, "the .ticket-glow overlay rule");
  const names = animationNames(glow);
  assert.deepEqual(names, ["ticket-glow"]);
  const animated = keyframeRules(rules, "ticket-glow").flatMap((step) =>
    declarations(step.body).map(([property]) => property),
  );
  assert.ok(animated.length > 0, "the ticket-glow keyframes");
  assert.deepEqual([...new Set(animated)], ["opacity"]);
});

test("a ticket gets its background only through .paper", () => {
  assert.deepEqual(stylesheets.flatMap(ticketBackgroundViolations), []);
});

test("the paper is one off-white colour with dark ink", () => {
  const paper = parseRules(paperCss).find((rule) => rule.selector === ".paper");
  assert.ok(paper, "the .paper rule");
  const values = new Map(declarations(paper.body));
  assert.equal(values.get("--paper"), "#f9f6ef");
  assert.equal(values.get("--color-base-100"), "#f9f6ef");
  assert.equal(values.get("--color-base-content"), "#14213d");
  assert.equal(values.get("background-color"), "var(--paper)");
  assert.equal(values.get("color"), "var(--color-base-content)");
  assert.match(values.get("background-image") ?? "", /var\(--paper-texture\)/);
});

test("no theme or season rule recolours the paper", () => {
  assert.deepEqual(stylesheets.flatMap(paperRecolourViolations), []);
});

test("the checkers catch a highlight or ticket that paints a background", () => {
  const sample = `
    @layer components {
      .ticket-glow { opacity: 0; animation: glow 1s both; background: red; }
      @keyframes glow { from { background-color: blue; } to { opacity: 0; } }
      .lot .flash { background-image: none; }
      .ticket--card:hover { background: white; }
      .ticket::before { background: red; }
      .ticket-shadow { background: red; }
      .paper .ticket { background-color: red; }
    }
    :root[data-theme="dark"] .paper { --paper: #000; }
    @media (prefers-color-scheme: dark) { :is(.a, .paper) { background: #000; } }
  `;
  assert.deepEqual(highlightViolations(sample), [
    ".ticket-glow: background",
    ".lot .flash: background-image",
    "@keyframes glow from: background-color",
  ]);
  assert.deepEqual(ticketBackgroundViolations(sample), [
    ".ticket--card:hover: background",
    ".paper .ticket: background-color",
  ]);
  assert.deepEqual(paperRecolourViolations(sample), [
    ':root[data-theme="dark"] .paper: --paper',
    ":is(.a, .paper): background",
  ]);
});
