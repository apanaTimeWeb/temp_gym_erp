// RESPONSIBILITY: Runs dynamic static audit of entity decorators, migration up() DDL, constraint lengths, and registry completeness (Rules 24C, 90 Gate 5, 91, 100).
// FLOW: Scans src/**/*-migrations/*.ts & *.entity.ts -> verifies balanced @Column(), <=63-byte constraints, and ordered registry sync.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT_DIR = process.cwd();
const SRC_DIR = join(ROOT_DIR, 'src');
const MASTER_REGISTRY = join(SRC_DIR, 'database/master-runtime-migrations.registry.ts');
const TENANT_REGISTRY = join(SRC_DIR, 'database/tenant-runtime-migrations.registry.ts');
const TIMESTAMPED_MIGRATION_FILE = /^\d{13}-[A-Z][A-Za-z0-9]+-[A-Z][A-Za-z0-9]+\.ts$/;

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

/** Extracts balanced parentheses body starting at the opening '(' index. */
function extractBalancedParens(source: string, openIndex: number): string {
  let depth = 0;
  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i];
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return source.slice(openIndex + 1, i);
    }
  }
  return '';
}

/** Extracts only the `up()` method body from a migration file so `down()` never pollutes parity checks. */
function extractUpBody(source: string): string {
  const match = /\bup\s*\([^)]*\)[^{]*\{/.exec(source);
  if (!match) return '';
  let depth = 0;
  for (let i = match.index + match[0].length - 1; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(match.index + match[0].length, i);
    }
  }
  return '';
}

function main(): void {
  const allFiles = walkFiles(SRC_DIR);
  const errors: string[] = [];

  // 1. Collect all timestamped migration files and ensure registry registration (Rule 24A / 24C).
  const registryText =
    readFileSync(MASTER_REGISTRY, 'utf8') +
    '\n' +
    readFileSync(TENANT_REGISTRY, 'utf8') +
    '\n' +
    readFileSync(join(SRC_DIR, 'core/database/master-runtime-migrations.registry.ts'), 'utf8') +
    '\n' +
    readFileSync(join(SRC_DIR, 'core/database/tenant-runtime-migrations.registry.ts'), 'utf8');
  const migrationFiles = allFiles.filter(
    (file) =>
      /[\\/](?:[a-z0-9-]+-)?migrations[\\/][^\\/]+\.ts$/.test(file) && !file.endsWith('.module.ts'),
  );
  const tableColumnsFromMigrations = new Map<string, Set<string>>();

  for (const file of migrationFiles) {
    const baseName = file.split(/[\\/]/).pop() ?? '';
    const rel = relative(ROOT_DIR, file);
    if (!TIMESTAMPED_MIGRATION_FILE.test(baseName)) {
      errors.push(`Non-canonical migration filename: ${rel}`);
      continue;
    }

    const stem = baseName.replace(/\.ts$/, '');
    if (!registryText.includes(stem)) {
      errors.push(`Orphan migration not registered in master/tenant registry: ${rel}`);
    }

    const upBody = extractUpBody(readFileSync(file, 'utf8'));

    // Check PostgreSQL 63-byte constraint limit (Rule 100).
    for (const match of upBody.matchAll(/"((?:PK|FK|UQ|IDX|CHK)_[^"]+)"/g)) {
      const name = match[1] ?? '';
      if (Buffer.byteLength(name, 'utf8') > 63) {
        errors.push(
          `Constraint exceeds 63 bytes (${Buffer.byteLength(name, 'utf8')}): ${name} in ${rel}`,
        );
      }
    }

    // Parse CREATE TABLE columns from up() body.
    for (const tbl of upBody.matchAll(
      /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?"([^"]+)"\s*\(([\s\S]*?)\)\s*`/gi,
    )) {
      const tableName = tbl[1] ?? '';
      const body = tbl[2] ?? '';
      const cols = tableColumnsFromMigrations.get(tableName) ?? new Set<string>();
      for (const colMatch of body.matchAll(/^\s*"([a-z0-9_]+)"\s+/gim)) {
        const colName = colMatch[1] ?? '';
        if (colName) cols.add(colName);
      }
      tableColumnsFromMigrations.set(tableName, cols);
    }

    // Parse forward additive ALTER TABLE ... ADD COLUMN [IF NOT EXISTS] columns from up() body.
    for (const alt of upBody.matchAll(
      /ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?"([^"]+)"([\s\S]*?)`/gi,
    )) {
      const tableName = alt[1] ?? '';
      const body = alt[2] ?? '';
      const cols = tableColumnsFromMigrations.get(tableName) ?? new Set<string>();
      for (const addMatch of body.matchAll(
        /ADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?"([a-z0-9_]+)"/gi,
      )) {
        const colName = addMatch[1] ?? '';
        if (colName) cols.add(colName);
      }
      if (cols.size > 0) tableColumnsFromMigrations.set(tableName, cols);
    }
  }

  // 2. Verify concrete @Entity() column definitions match parsed migrations (balanced parens — Rule 90 Gate 5).
  const entityFiles = allFiles.filter((file) => file.endsWith('.entity.ts'));
  for (const file of entityFiles) {
    const content = readFileSync(file, 'utf8');
    const rel = relative(ROOT_DIR, file);
    if (/\babstract\s+class\b/.test(content)) continue;

    const entityMatch = /@Entity\(([^)]*)\)/.exec(content);
    if (!entityMatch) continue;
    const tableMatch = /name\s*:\s*['"]([a-z0-9_]+)['"]|['"]([a-z0-9_]+)['"]/.exec(
      entityMatch[1] ?? '',
    );
    const tableName = tableMatch?.[1] ?? tableMatch?.[2];
    if (!tableName) continue;

    const knownCols = tableColumnsFromMigrations.get(tableName);
    if (!knownCols) {
      errors.push(`Entity table "${tableName}" missing from migration up() definitions: ${rel}`);
      continue;
    }

    for (const deco of content.matchAll(
      /@(?:Column|CreateDateColumn|UpdateDateColumn|DeleteDateColumn|PrimaryColumn|PrimaryGeneratedColumn)\s*\(/g,
    )) {
      const openIdx = (deco.index ?? 0) + deco[0].length - 1;
      const argsText = extractBalancedParens(content, openIdx);
      const nameMatch = /['"]?name['"]?\s*:\s*['"]([a-z0-9_]+)['"]/.exec(argsText);
      const colName = nameMatch?.[1];
      if (colName && !knownCols.has(colName)) {
        errors.push(`Column "${tableName}.${colName}" declared in ${rel} not found in migrations.`);
      }
    }
  }

  if (errors.length > 0) {
    console.error(`SQL parity audit FAILED with ${errors.length} issue(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(
    `SQL parity audit PASSED: ${migrationFiles.length} migration(s), ${entityFiles.length} entity file(s), ${tableColumnsFromMigrations.size} table(s).`,
  );
}

main();
