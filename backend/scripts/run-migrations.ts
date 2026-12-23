// RESPONSIBILITY: Executes or lists MASTER_RUNTIME_MIGRATIONS and TENANT_RUNTIME_MIGRATIONS explicitly (Rule 24A).
// FLOW: CLI `npm run db:migrate [--list | --tenant=<db_name>]` -> validates DB identifier -> runs pending migrations chronologically.

import 'reflect-metadata';

import { DataSource } from 'typeorm';

import { validateEnv } from '@/core/config/env.schema';

import { MASTER_HOST_ENTITIES } from '@/database/master-entities.registry';
import { MASTER_RUNTIME_MIGRATIONS } from '@/database/master-runtime-migrations.registry';
import { TENANT_HOST_ENTITIES } from '@/database/tenant-entities.registry';
import { TENANT_RUNTIME_MIGRATIONS } from '@/database/tenant-runtime-migrations.registry';

const TENANT_DB_NAME_PATTERN = /^[a-z][a-z0-9_]{2,62}$/;

/**
 * CLI migration runner enforcing canonical env keys (Rule 13), safe tenant DB allowlist (Rule 92),
 * and ordered registry execution (Rule 24A) for both MASTER_DB and TENANT_DB.
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--list')) {
    console.log('MASTER_RUNTIME_MIGRATIONS:');
    for (const mig of MASTER_RUNTIME_MIGRATIONS) console.log(`  - ${mig.name}`);
    console.log('TENANT_RUNTIME_MIGRATIONS:');
    for (const mig of TENANT_RUNTIME_MIGRATIONS) console.log(`  - ${mig.name}`);
    return;
  }

  const tenantArg = args.find((a) => a.startsWith('--tenant='));
  const targetTenantDb = tenantArg ? tenantArg.slice('--tenant='.length).trim() : null;
  if (targetTenantDb !== null && !TENANT_DB_NAME_PATTERN.test(targetTenantDb)) {
    throw new Error(`Rejected invalid tenant database name: ${targetTenantDb}`);
  }

  const env = validateEnv(process.env as Record<string, unknown>);
  const isTenant = targetTenantDb !== null;

  const dataSource = new DataSource({
    type: 'postgres',
    host: isTenant ? env.TENANT_DB_HOST : env.MASTER_DB_HOST,
    port: isTenant ? env.TENANT_DB_PORT : env.MASTER_DB_PORT,
    username: isTenant ? env.TENANT_DB_USERNAME : env.MASTER_DB_USERNAME,
    password: isTenant ? env.TENANT_DB_PASSWORD : env.MASTER_DB_PASSWORD,
    database: isTenant ? targetTenantDb : env.MASTER_DB_NAME,
    ssl: (isTenant ? env.TENANT_DB_SSL : env.MASTER_DB_SSL) ? { rejectUnauthorized: true } : false,
    synchronize: false,
    entities: isTenant ? [...TENANT_HOST_ENTITIES] : [...MASTER_HOST_ENTITIES],
    migrations: isTenant ? [...TENANT_RUNTIME_MIGRATIONS] : [...MASTER_RUNTIME_MIGRATIONS],
    migrationsTransactionMode: 'each',
  });

  await dataSource.initialize();
  try {
    const applied = await dataSource.runMigrations();
    const label = isTenant ? `TENANT_DB (${targetTenantDb})` : 'MASTER_DB';
    console.log(`Applied ${applied.length} ${label} migration(s).`);
  } finally {
    await dataSource.destroy();
  }
}

void main().catch((err: unknown) => {
  console.error('Migration runner failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
