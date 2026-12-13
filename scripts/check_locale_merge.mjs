// Verify the actual host's registered JSON sources, without replacing existing translations.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const source = readFileSync('src/i18n/messages.ts', 'utf8');
const imports = [...source.matchAll(/import\s+(\w+)\s+from\s+['"](@\/[^'"]+\.json)['"];?/g)];
const list = source.match(/const allSources[^=]*=\s*\[([\s\S]*?)\];/)?.[1] ?? '';
const identifiers = new Set(list.replace(/\/\/.*$/gm, '').split(',').map(value => value.trim()).filter(Boolean));
const seen = new Map();
const conflicts = [];
let registered = 0;
function visit(value, parts, file) {
  const key = JSON.stringify(parts);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if (seen.has(key)) conflicts.push({ key: parts.join('.'), first: seen.get(key).file, next: file });
    for (const [name, child] of Object.entries(value)) visit(child, [...parts, name], file);
    return;
  }
  const previous = seen.get(key);
  if (previous && JSON.stringify(previous.value) !== JSON.stringify(value)) {
    conflicts.push({ key: parts.join('.'), first: previous.file, next: file });
  } else if (!previous) seen.set(key, { file, value });
}
for (const [, name, path] of imports) {
  if (!identifiers.has(name)) continue;
  const file = resolve('src', path.slice(2));
  visit(JSON.parse(readFileSync(file, 'utf8')), [], path);
  registered += 1;
}
if (!registered || registered !== identifiers.size) {
  process.stderr.write('Locale registry discovery incomplete.\n');
  process.exitCode = 1;
}
for (const conflict of conflicts) {
  process.stderr.write(`Conflicting locale key ${conflict.key}: ${conflict.first} vs ${conflict.next}\n`);
}
process.stdout.write(`Checked ${registered} registered locale sources; ${conflicts.length} conflicting leaf keys. Active Hindi assembly and namespace ownership require separate verification.\n`);
if (conflicts.length) process.exitCode = 1;
