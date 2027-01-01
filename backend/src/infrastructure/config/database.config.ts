// RESPONSIBILITY: Builds MASTER_DB and bounded TENANT_DB TypeORM DataSource configurations (Rules 24, 39, 63, 88).
// FLOW: AppModule registers host entities/migrations -> DatabaseConfig -> MasterDataSourceProvider & TenantDataSourceManagerService.

import { Injectable } from '@nestjs/common';

import { AppConfigService } from '@/core/config/app-config.service';
import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { MASTER_RUNTIME_MIGRATIONS } from '@/core/database/master-runtime-migrations.registry';
import { TENANT_RUNTIME_MIGRATIONS } from '@/core/database/tenant-runtime-migrations.registry';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsLogEntity } from '@/core/entities/events-log.entity';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';
import { IdempotencyKeyEntity } from '@/core/entities/idempotency-key.entity';

import type { DataSourceOptions } from 'typeorm';

/** Safe identifier regex preventing SQL/DB-name injection when routing tenant databases (Rule 92). */
const TENANT_DB_NAME_PATTERN = /^[a-z][a-z0-9_]{2,62}$/;

/** Default core entity list guaranteeing pure infrastructure -> core dependency direction. */
const CORE_PLATFORM_ENTITIES = [
  EventsOutboxEntity,
  IdempotencyKeyEntity,
  AuditLogEntity,
  EventsLogEntity,
] as const;

type EntityList = DataSourceOptions['entities'];
type MigrationList = DataSourceOptions['migrations'];

/**
 * Centralized TypeORM PostgreSQL driver & pool budget configuration (Rule 63).
 * Enforces synchronize: false globally across all environments (Rule 24).
 */
@Injectable()
export class DatabaseConfig {
  private masterEntities: EntityList = [...CORE_PLATFORM_ENTITIES];
  private masterMigrations: MigrationList = [...MASTER_RUNTIME_MIGRATIONS];
  private tenantEntities: EntityList = [...CORE_PLATFORM_ENTITIES];
  private tenantMigrations: MigrationList = [...TENANT_RUNTIME_MIGRATIONS];

  constructor(private readonly appConfig: AppConfigService) {}

  /** Registers host-composed MASTER_DB entities and ordered migrations from src/app.module.ts. */
  registerMasterSchema(entities: EntityList, migrations: MigrationList): void {
    this.masterEntities = entities;
    this.masterMigrations = migrations;
  }

  /** Registers host-composed TENANT_DB entities and ordered migrations from src/app.module.ts. */
  registerTenantSchema(entities: EntityList, migrations: MigrationList): void {
    this.tenantEntities = entities;
    this.tenantMigrations = migrations;
  }

  /** Builds DataSourceOptions for the central MASTER_DB (MASTER_GLOBAL / PLATFORM_SCOPED). */
  buildMasterDataSourceOptions(): DataSourceOptions {
    const ssl = this.appConfig.get('MASTER_DB_SSL');
    return {
      type: 'postgres',
      name: 'master',
      host: this.appConfig.get('MASTER_DB_HOST'),
      port: this.appConfig.get('MASTER_DB_PORT'),
      username: this.appConfig.get('MASTER_DB_USERNAME'),
      password: this.appConfig.get('MASTER_DB_PASSWORD'),
      database: this.appConfig.get('MASTER_DB_NAME'),
      synchronize: false,
      ssl: ssl ? { rejectUnauthorized: true } : false,
      entities: this.masterEntities,
      migrations: this.masterMigrations,
      migrationsRun: false,
      extra: {
        max: this.appConfig.get('MASTER_DB_POOL_MAX'),
        min: this.appConfig.get('MASTER_DB_POOL_MIN'),
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: TIMEOUT_CONFIG.DB_CONNECTION_ACQUIRE_MS,
        statement_timeout: TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS,
        idle_in_transaction_session_timeout: TIMEOUT_CONFIG.DB_IDLE_IN_TRANSACTION_MS,
      },
    };
  }

  /**
   * Builds bounded DataSourceOptions for a single validated tenant database (Rule 39 & Rule 63).
   * @param tenantDbName - Server-resolved tenant DB identifier (NEVER raw client header).
   */
  buildTenantDataSourceOptions(tenantDbName: string): DataSourceOptions {
    if (!TENANT_DB_NAME_PATTERN.test(tenantDbName)) {
      throw new Error(`Invalid tenant database identifier rejected: ${tenantDbName}`);
    }

    const ssl = this.appConfig.get('TENANT_DB_SSL');
    return {
      type: 'postgres',
      name: `tenant:${tenantDbName}`,
      host: this.appConfig.get('TENANT_DB_HOST'),
      port: this.appConfig.get('TENANT_DB_PORT'),
      username: this.appConfig.get('TENANT_DB_USERNAME'),
      password: this.appConfig.get('TENANT_DB_PASSWORD'),
      database: tenantDbName,
      synchronize: false,
      ssl: ssl ? { rejectUnauthorized: true } : false,
      entities: this.tenantEntities,
      migrations: this.tenantMigrations,
      migrationsRun: false,
      extra: {
        max: this.appConfig.get('TENANT_DB_POOL_MAX'),
        min: this.appConfig.get('TENANT_DB_POOL_MIN'),
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: TIMEOUT_CONFIG.DB_CONNECTION_ACQUIRE_MS,
        statement_timeout: TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS,
        idle_in_transaction_session_timeout: TIMEOUT_CONFIG.DB_IDLE_IN_TRANSACTION_MS,
      },
    };
  }
}
