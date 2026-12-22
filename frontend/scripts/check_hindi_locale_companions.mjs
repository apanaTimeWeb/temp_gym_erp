// Diagnostic for Hindi companion dictionaries; no runtime fallback or translation fabrication.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { registeredLocalePaths, auditLocaleSources } from './check_locale_merge.mjs';

function leaves(value, prefix = [], result = new Set()) {
  if (typeof value === 'string') result.add(JSON.stringify(prefix));
  else if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) leaves(child, [...prefix, key], result);
  } else throw new Error('Invalid locale leaf: ' + prefix.join('.'));
  return result;
}
const registered = registeredLocalePaths(readFileSync('src/i18n/messages.ts', 'utf8'));
const hindiRegistry = registeredLocalePaths(readFileSync('src/i18n/messages-hi.ts', 'utf8'));
const hindiSources = [];
let missing = 0, parity = 0;
for (const en of registered) {
  const hi = en.endsWith('_en.json') ? en.slice(0, -8) + '_hi.json' : en.endsWith('/en.json') ? en.slice(0, -7) + 'hi.json' : en;
  if (hi === en || !existsSync(resolve('src', hi.slice(2)))) {
    console.error('Missing Hindi companion for ' + en);
    missing++;
    continue;
  }
  const english = JSON.parse(readFileSync(resolve('src', en.slice(2)), 'utf8'));
  const hindi = JSON.parse(readFileSync(resolve('src', hi.slice(2)), 'utf8'));
  const enKeys = leaves(english), hiKeys = leaves(hindi);
  const absent = [...enKeys].filter(key => !hiKeys.has(key));
  const extra = [...hiKeys].filter(key => !enKeys.has(key));
  parity += absent.length + extra.length;
  for (const key of absent) console.error(hi + ' missing ' + key);
  for (const key of extra) console.error(hi + ' extra ' + key);
  hindiSources.push({ file: hi, messages: hindi });
}
const conflicts = auditLocaleSources(hindiSources);
for (const item of conflicts) console.error('Hindi collision ' + item.key + ': ' + item.first + ' vs ' + item.next);
console.log('Hindi companions ' + hindiSources.length + '/' + registered.length + '; missing ' + missing + '; parity defects ' + parity + '; collisions ' + conflicts.length);
const expectedRegistry = registered.map(en => en.endsWith('_en.json') ? en.slice(0, -8) + '_hi.json' : en.endsWith('/en.json') ? en.slice(0, -7) + 'hi.json' : en);
const registryMatches = JSON.stringify(hindiRegistry) === JSON.stringify(expectedRegistry);
if (!registryMatches) console.error('Hindi runtime registry order differs from audited EN companion mapping.');
if (missing || parity || conflicts.length || !registryMatches) process.exitCode = 1;
