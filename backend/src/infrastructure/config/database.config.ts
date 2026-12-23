// RESPONSIBILITY: Builds MASTER_DB and bounded TENANT_DB TypeORM DataSource configurations (Rules 24, 39, 63, 88).
// FLOW: AppConfigService -> DatabaseConfig -> MasterDataSourceProvider & TenantDataSourceManagerService.

import { Injectable } from '@nestjs/common';

import type { DataSourceOptions } from 'typeorm';

import { AppConfigService } from '@/core/config/app-config.service';
import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { MASTER_RUNTIME_MIGRATIONS } from '@/core/database/master-runtime-migrations.registry';
import { TENANT_RUNTIME_MIGRATIONS } from '@/core/database/tenant-runtime-migrations.registry';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsLogEntity } from '@/core/entities/events-log.entity';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';
import { IdempotencyKeyEntity } from '@/core/entities/idempotency-key.entity';

/** Safe identifier regex preventing SQL/DB-name injection when routing tenant databases (Rule 92). */
const TENANT_DB_NAME_PATTERN = /^[a-z][a-z0-9_]{2,62}$/;

/**
 * Centralized TypeORM PostgreSQL driver & pool budget configuration (Rule 63).
 * Enforces synchronize: false globally across all environments (Rule 24).
 */
@Injectable()
export class DatabaseConfig {
  constructor(private readonly appConfig: AppConfigService) {}

  /**
   * Builds DataSourceOptions for the central MASTER_DB (MASTER_GLOBAL / PLATFORM_SCOPED).
   */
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
      entities: [EventsOutboxEntity, IdempotencyKeyEntity, AuditLogEntity, EventsLogEntity],
      migrations: [...MASTER_RUNTIME_MIGRATIONS],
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
   *
   * @param tenantDbName - Server-resolved tenant DB identifier (NEVER raw client header).
   * @throws Error if tenantDbName fails strict identifier allowlist validation.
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
      entities: [EventsOutboxEntity, IdempotencyKeyEntity, AuditLogEntity, EventsLogEntity],
      migrations: [...TENANT_RUNTIME_MIGRATIONS],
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
