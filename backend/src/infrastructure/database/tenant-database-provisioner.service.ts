// RESPONSIBILITY: Physical PostgreSQL tenant database provisioner running CREATE DATABASE + TypeORM TENANT_RUNTIME_MIGRATIONS (opt-in via TENANT_AUTO_PROVISION_DB).
// FLOW: Superadmin create/provision -> TenantDatabaseProvisionerService.provisionDatabase(dbName) -> CREATE DATABASE -> runMigrations({ transaction: 'each' }).

import { BadRequestException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { Client } from 'pg';
import { DataSource } from 'typeorm';

import { AppConfigService } from '@/core/config/app-config.service';
import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { TENANT_RUNTIME_MIGRATIONS } from '@/database/tenant-runtime-migrations.registry';

const SAFE_DB_NAME_PATTERN = /^[a-z][a-z0-9_]{2,62}$/;
const SAFE_TEST_DB_PATTERN = /^sg_test_[a-z0-9_]{2,50}$/;

export interface TenantProvisionResult {
  readonly dbName: string;
  readonly createdDatabase: boolean;
  readonly migrationsExecuted: number;
  readonly migrationNames: readonly string[];
}

/**
 * Provisions isolated physical PostgreSQL databases for tenants safely without SQL injection.
 */
@Injectable()
export class TenantDatabaseProvisionerService {
  private readonly logger = new Logger(TenantDatabaseProvisionerService.name);

  constructor(private readonly appConfig: AppConfigService) {}

  isAutoProvisionEnabled(): boolean {
    return this.appConfig.get('TENANT_AUTO_PROVISION_DB');
  }

  private assertSafeDbName(dbName: string): string {
    const clean = dbName.trim().toLowerCase();
    if (!SAFE_DB_NAME_PATTERN.test(clean)) {
      throw new BadRequestException({
        message: 'Invalid tenant database identifier.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'TENANT.DB_NAME.INVALID',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    return clean;
  }

  private buildAdminClient(): Client {
    return new Client({
      host: this.appConfig.get('TENANT_DB_HOST'),
      port: this.appConfig.get('TENANT_DB_PORT'),
      user: this.appConfig.get('TENANT_DB_USERNAME'),
      password: this.appConfig.get('TENANT_DB_PASSWORD'),
      database: 'postgres',
      ssl: this.appConfig.get('TENANT_DB_SSL') ? { rejectUnauthorized: true } : false,
    });
  }

  /** Creates the physical DB if absent and runs all TENANT_RUNTIME_MIGRATIONS sequentially. */
  async provisionDatabase(rawDbName: string): Promise<TenantProvisionResult> {
    const dbName = this.assertSafeDbName(rawDbName);
    const admin = this.buildAdminClient();
    let createdDatabase = false;

    await admin.connect();
    try {
      const exists = await admin.query<{ one: number }>(
        `SELECT 1 AS one FROM pg_database WHERE datname = $1 LIMIT 1`,
        [dbName],
      );
      if (exists.rowCount === 0) {
        // Double-quoted strictly after SAFE_DB_NAME_PATTERN validation.
        try {
          await admin.query(`CREATE DATABASE "${dbName}"`);
          createdDatabase = true;
          this.logger.log(`Created physical tenant database db=${dbName}`);
        } catch (err: unknown) {
          const pgCode = (err as { code?: unknown } | null)?.code;
          if (pgCode !== '42P04') throw err;
          this.logger.log(`Physical tenant database already exists db=${dbName}`);
        }
      }
    } finally {
      await admin.end().catch(() => undefined);
    }

    const ds = new DataSource({
      type: 'postgres',
      host: this.appConfig.get('TENANT_DB_HOST'),
      port: this.appConfig.get('TENANT_DB_PORT'),
      username: this.appConfig.get('TENANT_DB_USERNAME'),
      password: this.appConfig.get('TENANT_DB_PASSWORD'),
      database: dbName,
      ssl: this.appConfig.get('TENANT_DB_SSL') ? { rejectUnauthorized: true } : false,
      synchronize: false,
      migrationsRun: false,
      migrations: [...TENANT_RUNTIME_MIGRATIONS],
    });

    await ds.initialize();
    try {
      const executed = await ds.runMigrations({ transaction: 'each' });
      const names = executed.map((m) => m.name);
      this.logger.log(`Tenant migrations complete db=${dbName} count=${names.length}`);
      return {
        dbName,
        createdDatabase,
        migrationsExecuted: names.length,
        migrationNames: names,
      };
    } finally {
      if (ds.isInitialized) await ds.destroy().catch(() => undefined);
    }
  }

  /** Drops disposable test databases (strictly refused in production and restricted to sg_test_* prefix). */
  async dropTestDatabase(rawDbName: string): Promise<void> {
    if (this.appConfig.isProduction()) {
      throw new Error('dropTestDatabase is strictly forbidden in production.');
    }
    const dbName = rawDbName.trim().toLowerCase();
    if (!SAFE_TEST_DB_PATTERN.test(dbName)) {
      throw new Error('dropTestDatabase only allows databases matching /^sg_test_[a-z0-9_]{2,50}$/.');
    }
    const admin = this.buildAdminClient();
    await admin.connect();
    try {
      await admin.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
        [dbName],
      );
      await admin.query(`DROP DATABASE IF EXISTS "${dbName}"`);
    } finally {
      await admin.end().catch(() => undefined);
    }
  }
}
