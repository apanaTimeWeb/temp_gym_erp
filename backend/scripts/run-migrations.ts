// RESPONSIBILITY: Executes or lists MASTER_RUNTIME_MIGRATIONS explicitly with zero wildcard globs (Rule 24A).
// FLOW: CLI `npm run db:migrate [--list]` -> reads canonical EnvSchema -> runs pending migrations in chronological order.

import 'reflect-metadata';

import { DataSource } from 'typeorm';

import { validateEnv } from '@/core/config/env.schema';
import { MASTER_RUNTIME_MIGRATIONS } from '@/core/database/master-runtime-migrations.registry';
import { TENANT_RUNTIME_MIGRATIONS } from '@/core/database/tenant-runtime-migrations.registry';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsLogEntity } from '@/core/entities/events-log.entity';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';
import { IdempotencyKeyEntity } from '@/core/entities/idempotency-key.entity';

/**
 * CLI migration runner enforcing canonical env keys (Rule 13) and ordered registry execution (Rule 24A).
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const listOnly = args.includes('--list');

  if (listOnly) {
    console.log('MASTER_RUNTIME_MIGRATIONS:');
    for (const mig of MASTER_RUNTIME_MIGRATIONS) {
      console.log(`  - ${mig.name}`);
    }
    console.log('TENANT_RUNTIME_MIGRATIONS:');
    for (const mig of TENANT_RUNTIME_MIGRATIONS) {
      console.log(`  - ${mig.name}`);
    }
    return;
  }

  const env = validateEnv(process.env as Record<string, unknown>);
  const dataSource = new DataSource({
    type: 'postgres',
    host: env.MASTER_DB_HOST,
    port: env.MASTER_DB_PORT,
    username: env.MASTER_DB_USERNAME,
    password: env.MASTER_DB_PASSWORD,
    database: env.MASTER_DB_NAME,
    ssl: env.MASTER_DB_SSL ? { rejectUnauthorized: true } : false,
    synchronize: false,
    entities: [EventsOutboxEntity, IdempotencyKeyEntity, AuditLogEntity, EventsLogEntity],
    migrations: [...MASTER_RUNTIME_MIGRATIONS],
    migrationsTransactionMode: 'each',
  });

  await dataSource.initialize();
  try {
    const applied = await dataSource.runMigrations();
    console.log(`Applied ${applied.length} MASTER_DB migration(s).`);
  } finally {
    await dataSource.destroy();
  }
}

void main().catch((err: unknown) => {
  console.error('Migration runner failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
