// Check the actual host registry in its runtime order, including structural collisions.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function registeredLocalePaths(source) {
  const imports = new Map([...source.matchAll(/import\s+(\w+)\s+from\s+['"](@\/[^'"]+\.json)['"];?/g)]
    .map(([, name, path]) => [name, path]));
  const list = source.match(/const allSources[^=]*=\s*\[([\s\S]*?)\];/)?.[1] ?? '';
  const names = list.replace(/\/\/.*$/gm, '').split(',').map(value => value.trim()).filter(Boolean);
  if (!names.length || new Set(names).size !== names.length || names.some(name => !imports.has(name))) {
    throw new Error('Locale registry discovery incomplete or duplicated.');
  }
  return names.map(name => imports.get(name));
}

export function auditLocaleSources(sources) {
  const seen = new Map();
  const conflicts = [];
  function visit(value, parts, file) {
    const key = JSON.stringify(parts);
    const branch = value !== null && typeof value === 'object' && !Array.isArray(value);
    const previous = seen.get(key);
    if (previous && (previous.branch !== branch || (!branch && JSON.stringify(previous.value) !== JSON.stringify(value)))) {
      conflicts.push({ key: parts.join('.'), first: previous.file, next: file });
    }
    seen.set(key, { branch, value, file });
    if (branch) for (const [name, child] of Object.entries(value)) visit(child, [...parts, name], file);
  }
  for (const { file, messages } of sources) visit(messages, [], file);
  return conflicts;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const source = readFileSync('src/i18n/messages.ts', 'utf8');
    const paths = registeredLocalePaths(source);
    const conflicts = auditLocaleSources(paths.map(file => ({
      file, messages: JSON.parse(readFileSync(resolve('src', file.slice(2)), 'utf8')),
    })));
    for (const conflict of conflicts) {
      process.stderr.write(`Conflicting locale key ${conflict.key}: ${conflict.first} vs ${conflict.next}\n`);
    }
    process.stdout.write(`Checked ${paths.length} registered locale sources; ${conflicts.length} collision events. Host inline messages, active Hindi assembly and namespace ownership require separate verification.\n`);
    if (conflicts.length) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(String(error) + '\n');
    process.exitCode = 1;
  }
}
