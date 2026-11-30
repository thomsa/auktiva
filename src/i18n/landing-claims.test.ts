import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { locales } from "./config";
import {
  SITE_DESCRIPTION,
  SITE_DESCRIPTION_SHORT,
} from "../components/common/seo";
import { HOW_IT_WORKS_STEP_KEYS } from "../components/landing/how-it-works-steps";

type MessageTree = { [key: string]: string | MessageTree };

const MESSAGES_DIR = path.join(process.cwd(), "messages");

const PINNED_HEADLINES: Record<string, { title: string; highlight: string }> = {
  en: { title: "Free Auction Platform", highlight: "Simple and Social" },
  de: { title: "Auktionen", highlight: "einfach & sozial" },
  es: { title: "Subastas hechas", highlight: "simples y sociales" },
  hu: { title: "Aukciózz", highlight: "egyszerűen, közösségben" },
  pl: { title: "Aukcje", highlight: "proste i społecznościowe" },
};

const FORBIDDEN_PHRASES = [
  "free forever",
  "no limits",
  "unlimited",
  "no fees ever",
  "bid sheet",
  "raised",
];

const LOCALIZED_FORBIDDEN_PHRASES: Record<string, string[]> = {
  en: ["100%"],
  de: ["100%", "keine Limits"],
  es: ["100%", "sin límites"],
  hu: ["100%", "nincsenek korlátok"],
  pl: ["100%", "bez limitów"],
};

function readLanding(locale: string): MessageTree {
  const file = path.join(MESSAGES_DIR, locale, "landing.json");
  const messages = JSON.parse(readFileSync(file, "utf8")) as MessageTree;
  return messages.landing as MessageTree;
}

function flattenValues(
  tree: MessageTree,
  prefix = "",
): Array<[string, string]> {
  return Object.entries(tree).flatMap(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string"
      ? [[fullKey, value] as [string, string]]
      : flattenValues(value, fullKey);
  });
}

function section(tree: MessageTree, key: string): MessageTree {
  return tree[key] as MessageTree;
}

function keysContaining(
  entries: Array<[string, string]>,
  phrases: string[],
): string[] {
  return entries
    .filter(([, value]) =>
      phrases.some((phrase) =>
        value.toLowerCase().includes(phrase.toLowerCase()),
      ),
    )
    .map(([key]) => key);
}

test("every locale has a pinned headline", () => {
  assert.deepEqual(Object.keys(PINNED_HEADLINES).sort(), [...locales].sort());
});

for (const locale of locales) {
  test(`${locale} hero headline is unchanged`, () => {
    const hero = section(readLanding(locale), "hero");
    assert.equal(hero.title, PINNED_HEADLINES[locale].title);
    assert.equal(hero.titleHighlight, PINNED_HEADLINES[locale].highlight);
  });

  test(`${locale} has no cta.freeForever`, () => {
    const cta = section(readLanding(locale), "cta");
    assert.equal(Object.hasOwn(cta, "freeForever"), false);
  });

  test(`${locale} has no impact section`, () => {
    assert.equal(Object.hasOwn(readLanding(locale), "impact"), false);
  });

  test(`${locale} landing copy has no forbidden claims`, () => {
    const entries = flattenValues(readLanding(locale));
    const phrases = [
      ...FORBIDDEN_PHRASES,
      ...LOCALIZED_FORBIDDEN_PHRASES[locale],
    ];
    assert.deepEqual(keysContaining(entries, phrases), []);
  });

  test(`${locale} how it works has every rendered step`, () => {
    const howItWorks = section(readLanding(locale), "howItWorks");
    const stepKeys = Object.keys(howItWorks).filter((key) =>
      /^step\d+$/.test(key),
    );
    assert.deepEqual(stepKeys, [...HOW_IT_WORKS_STEP_KEYS]);
    for (const key of HOW_IT_WORKS_STEP_KEYS) {
      const step = section(howItWorks, key);
      assert.equal(typeof step.title, "string");
      assert.equal(typeof step.description, "string");
    }
  });
}

test("how it works renders exactly five steps", () => {
  assert.equal(HOW_IT_WORKS_STEP_KEYS.length, 5);
});

test("en how it works description says five steps", () => {
  const description = String(
    section(readLanding("en"), "howItWorks").sectionDescription,
  );
  assert.match(description, /\bfive\b/i);
  assert.doesNotMatch(description, /\bfour\b/i);
});

test("site descriptions have no forbidden claims", () => {
  const entries: Array<[string, string]> = [
    ["SITE_DESCRIPTION", SITE_DESCRIPTION],
    ["SITE_DESCRIPTION_SHORT", SITE_DESCRIPTION_SHORT],
  ];
  const phrases = [...FORBIDDEN_PHRASES, "100%", "no fees"];
  assert.deepEqual(keysContaining(entries, phrases), []);
});
