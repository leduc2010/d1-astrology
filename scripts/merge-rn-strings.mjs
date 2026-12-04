#!/usr/bin/env node
/**
 * Merges src/i18n/rn-strings.json (RN-only strings, { locale: { key: text } }) into the generated
 * src/i18n/locales/*.json and adds new keys to STRING_KEYS in src/i18n/generated/keys.ts, without
 * the Kotlin Android resources that `npm run i18n:convert` needs. Additive: keys removed from
 * rn-strings.json stay until the next full convert, and a key that clashes with an Android string
 * is only caught there. Checks placeholders against English. Run with `npm run i18n:merge`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const I18N = join(ROOT, 'src', 'i18n');
const rn = JSON.parse(readFileSync(join(I18N, 'rn-strings.json'), 'utf8'));
const english = rn.en ?? {};

const sortedJson = (object) =>
  `${JSON.stringify(Object.fromEntries(Object.keys(object).sort().map((k) => [k, object[k]])), null, 2)}\n`;

const placeholders = (text) => [...new Set(text.match(/\{\{\w+\}\}/g) ?? [])].sort().join(',');
const keysSource = readFileSync(join(I18N, 'generated', 'keys.ts'), 'utf8');
const arrayBlock = keysSource.match(/export const ARRAY_KEYS = \[\n([\s\S]*?)\n\] as const;/);
const arrayKeys = new Set((arrayBlock?.[1] ?? '').split('\n').map((line) => line.trim().replace(/^'|',$/g, '')));

for (const [locale, strings] of Object.entries(rn)) {
  const path = join(I18N, 'locales', `${locale}.json`);
  if (!existsSync(path)) throw new Error(`rn-strings.json: locale ${locale} has no file ${path}`);
  const current = JSON.parse(readFileSync(path, 'utf8'));
  for (const [key, text] of Object.entries(strings)) {
    if (!(key in english)) throw new Error(`rn-strings.json: ${locale}/${key} has no English text`);
    if (typeof text !== 'string') throw new Error(`rn-strings.json: ${locale}/${key} is not a string`);
    if (arrayKeys.has(key)) throw new Error(`rn-strings.json: ${key} is a string-array name`);
    if (placeholders(text) !== placeholders(english[key])) {
      throw new Error(`rn-strings.json: ${locale}/${key} placeholders differ from English`);
    }
    current[key] = text;
  }
  writeFileSync(path, sortedJson(current));
}

const keysPath = join(I18N, 'generated', 'keys.ts');
const keys = readFileSync(keysPath, 'utf8');
const block = /export const STRING_KEYS = \[\n([\s\S]*?)\n\] as const;/;
const match = keys.match(block);
if (!match) throw new Error('keys.ts: STRING_KEYS not found');
const names = new Set(match[1].split('\n').map((line) => line.trim().replace(/^'|',$/g, '')));
for (const key of Object.keys(english)) names.add(key);
const list = [...names].sort().map((k) => `  '${k}',`).join('\n');
writeFileSync(keysPath, keys.replace(block, `export const STRING_KEYS = [\n${list}\n] as const;`));
console.log(`merged ${Object.keys(rn).length} locales, ${Object.keys(english).length} RN keys`);
