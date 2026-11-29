import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { defaultLocale, locales } from "./config";

type MessageTree = { [key: string]: string | MessageTree };

const MESSAGES_DIR = path.join(process.cwd(), "messages");
const MESSAGE_FILE_COUNT = 14;
const FORBIDDEN_PHRASE = /bid sheet/i;

function listMessageFiles(locale: string): string[] {
  return readdirSync(path.join(MESSAGES_DIR, locale))
    .filter((file) => file.endsWith(".json"))
    .sort();
}

function readMessages(locale: string, file: string): MessageTree {
  return JSON.parse(
    readFileSync(path.join(MESSAGES_DIR, locale, file), "utf8"),
  );
}

function flattenMessages(
  tree: MessageTree,
  prefix = "",
): Array<[string, string]> {
  return Object.entries(tree).flatMap(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string"
      ? [[fullKey, value] as [string, string]]
      : flattenMessages(value, fullKey);
  });
}

function keysOf(locale: string, file: string): Set<string> {
  return new Set(
    flattenMessages(readMessages(locale, file)).map(([key]) => key),
  );
}

function keysMissingFrom(source: Set<string>, target: Set<string>): string[] {
  return [...source].filter((key) => !target.has(key));
}

const referenceFiles = listMessageFiles(defaultLocale);
const otherLocales = locales.filter((locale) => locale !== defaultLocale);

test("every locale ships the same message files", () => {
  assert.equal(referenceFiles.length, MESSAGE_FILE_COUNT);
  for (const locale of otherLocales) {
    assert.deepEqual(listMessageFiles(locale), referenceFiles, locale);
  }
});

for (const file of referenceFiles) {
  for (const locale of otherLocales) {
    test(`${locale}/${file} has the same keys as ${defaultLocale}`, () => {
      const reference = keysOf(defaultLocale, file);
      const translated = keysOf(locale, file);

      assert.deepEqual(
        {
          missing: keysMissingFrom(reference, translated),
          extra: keysMissingFrom(translated, reference),
        },
        { missing: [], extra: [] },
      );
    });
  }
}

test('no message value says "bid sheet"', () => {
  const offenders = locales.flatMap((locale) =>
    listMessageFiles(locale).flatMap((file) =>
      flattenMessages(readMessages(locale, file))
        .filter(([, value]) => FORBIDDEN_PHRASE.test(value))
        .map(([key]) => `${locale}/${file}: ${key}`),
    ),
  );

  assert.deepEqual(offenders, []);
});
