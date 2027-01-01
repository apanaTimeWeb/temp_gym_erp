// RESPONSIBILITY: Merges co-located {submodule}-locales/{lang}/*.json bundles at build time without central business locales (Rule 107).
// FLOW: `npm run locales:merge` -> scans src/backend-*/**/*-locales/{en,hi}/*.json -> writes dist/locales/{lang}.json.

import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC_DIR = join(process.cwd(), 'src');
const OUT_DIR = join(process.cwd(), 'dist/locales');
const ACTIVE_LANGUAGES = ['en', 'hi'] as const;

function walkJsonFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walkJsonFiles(full));
    } else if (full.endsWith('.json')) {
      results.push(full);
    }
  }
  return results;
}

function deepMerge(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      typeof target[key] === 'object' &&
      target[key] !== null &&
      !Array.isArray(target[key])
    ) {
      deepMerge(target[key] as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      target[key] = value;
    }
  }
}

function main(): void {
  const allJson = walkJsonFiles(SRC_DIR);
  mkdirSync(OUT_DIR, { recursive: true });

  for (const lang of ACTIVE_LANGUAGES) {
    const merged: Record<string, unknown> = {};
    const token = `-locales${process.platform === 'win32' ? '\\' : '/'}${lang}${process.platform === 'win32' ? '\\' : '/'}`;
    const langFiles = allJson.filter((file) => file.includes(token));

    for (const file of langFiles) {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
      deepMerge(merged, parsed);
    }

    const outPath = join(OUT_DIR, `${lang}.json`);
    writeFileSync(outPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
    console.log(`Merged ${langFiles.length} locale file(s) -> ${outPath}`);
  }
}

main();
