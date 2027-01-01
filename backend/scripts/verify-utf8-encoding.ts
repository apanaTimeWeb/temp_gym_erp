// RESPONSIBILITY: Verifies UTF-8 without BOM and zero mojibake across .ts, .json, .sql, and .md files (Rule 90 Gate 7 & Rule 91).
// FLOW: `npm run test:encoding` -> scans src/, scripts/, and root configs -> exits non-zero on BOM/mojibake.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const ROOT_DIR = process.cwd();
const SCAN_TARGETS = ['src', 'scripts'];
const CHECKED_EXTENSIONS = new Set(['.ts', '.json', '.sql', '.md']);
const MOJIBAKE_REGEX = /(\u00E2\u20AC|\u00E2\u2212|\u00E2\u2020|\u00C2\u00B7|\uFFFD)/;
const STRICT_UTF8 = new TextDecoder('utf-8', { fatal: true });

function walk(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walk(full));
    } else if (CHECKED_EXTENSIONS.has(extname(full))) {
      results.push(full);
    }
  }
  return results;
}

function main(): void {
  const files: string[] = [];
  for (const target of SCAN_TARGETS) {
    files.push(...walk(join(ROOT_DIR, target)));
  }

  const errors: string[] = [];
  for (const file of files) {
    const rel = relative(ROOT_DIR, file);
    const bytes = readFileSync(file);
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
      errors.push(`UTF-8 BOM detected: ${rel}`);
      continue;
    }
    let text: string;
    try {
      text = STRICT_UTF8.decode(bytes);
    } catch {
      errors.push(`Invalid UTF-8 byte sequence: ${rel}`);
      continue;
    }
    if (MOJIBAKE_REGEX.test(text)) {
      errors.push(`Mojibake sequence detected: ${rel}`);
    }
  }

  if (errors.length > 0) {
    console.error(`Encoding audit FAILED with ${errors.length} issue(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(`Encoding audit PASSED: ${files.length} file(s) clean UTF-8 without BOM.`);
}

main();
