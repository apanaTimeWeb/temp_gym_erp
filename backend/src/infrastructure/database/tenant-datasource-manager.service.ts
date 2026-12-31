// RESPONSIBILITY: Manages bounded LRU cache of per-tenant TypeORM DataSources with idle eviction & total pool cap (Rules 25, 39, 63).
// FLOW: Authorized TenantContext -> TenantDataSourceManagerService.getTenantDataSource() -> cached/evicted pool -> TENANT_DB.

import {
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';

import { types as pgTypes } from 'pg';
import { DataSource } from 'typeorm';

import { AppConfigService } from '@/core/config/app-config.service';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { DatabaseConfig } from '@/infrastructure/config/database.config';
import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

// BUG-0258: Keep PostgreSQL DATE (OID 1082) as exact civil YYYY-MM-DD strings across all tenant pools & tests.
pgTypes.setTypeParser(1082, (value: string): string => value);

interface CachedTenantPool {
  dataSource: DataSource;
  lastUsedAt: number;
}

/**
 * Bounded LRU tenant connection-pool manager enforcing PostgreSQL max_connections budgets (Rule 39 & Rule 63).
 * Raw client headers NEVER select a tenant DB — only server-resolved TenantContext.tenantDbKey is accepted.
 */
@Injectable()
export class TenantDataSourceManagerService implements OnModuleDestroy {
  private readonly logger = new Logger(TenantDataSourceManagerService.name);
  private readonly pools = new Map<string, CachedTenantPool>();
  private readonly pending = new Map<string, Promise<DataSource>>();

  constructor(
    private readonly databaseConfig: DatabaseConfig,
    private readonly tenantContext: TenantContextService,
    private readonly appConfig: AppConfigService,
  ) {}

  /**
   * Resolves the initialized DataSource for the current request's server-authorized tenant DB.
   *
   * @throws ServiceUnavailableException when tenant DB key is absent or pool initialization fails.
   */
  async getCurrentTenantDataSource(): Promise<DataSource> {
    const tenantDbKey = this.tenantContext.getTenantScope().tenantDbKey;
    if (!tenantDbKey) {
      throw new ServiceUnavailableException({
        message: 'Tenant database routing context is not initialized.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: CORE_ERROR_CODES.TENANT_DB_UNAVAILABLE,
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }
    return this.getTenantDataSource(tenantDbKey);
  }

  /**
   * Retrieves or lazily opens a bounded pool for the specified validated tenant DB identifier.
   * Evicts idle/LRU pools before exceeding TENANT_DB_MAX_ACTIVE_POOLS.
   */
  async getTenantDataSource(tenantDbKey: string): Promise<DataSource> {
    const existing = this.pools.get(tenantDbKey);
    if (existing?.dataSource.isInitialized) {
      existing.lastUsedAt = Date.now();
      this.pools.delete(tenantDbKey);
      this.pools.set(tenantDbKey, existing);
      return existing.dataSource;
    }

    const inFlight = this.pending.get(tenantDbKey);
    if (inFlight) {
      return inFlight;
    }

    const promise = this.openTenantPool(tenantDbKey).finally(() => {
      this.pending.delete(tenantDbKey);
    });
    this.pending.set(tenantDbKey, promise);
    return promise;
  }

  /**
   * Returns current number of active cached tenant pools (exported to Prometheus metrics — Rule 32).
   */
  getActivePoolCount(): number {
    return this.pools.size;
  }

  /**
   * Destroys all cached tenant DataSources gracefully during SIGINT/SIGTERM shutdown (Rule 25).
   */
  async onModuleDestroy(): Promise<void> {
    const entries = Array.from(this.pools.entries());
    this.pools.clear();
    for (const [key, entry] of entries) {
      if (entry.dataSource.isInitialized) {
        await entry.dataSource.destroy();
        this.logger.log(`Closed tenant pool key=${key}`);
      }
    }
  }

  private async openTenantPool(tenantDbKey: string): Promise<DataSource> {
    await this.evictExpiredOrOverflowPools();
    try {
      const ds = new DataSource(this.databaseConfig.buildTenantDataSourceOptions(tenantDbKey));
      await ds.initialize();
      this.pools.set(tenantDbKey, { dataSource: ds, lastUsedAt: Date.now() });
      return ds;
    } catch {
      throw new ServiceUnavailableException({
        message: 'Tenant database is temporarily unavailable.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: CORE_ERROR_CODES.TENANT_DB_UNAVAILABLE,
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }
  }

  private async evictExpiredOrOverflowPools(): Promise<void> {
    const now = Date.now();
    const idleLimit = this.appConfig.get('TENANT_DB_POOL_IDLE_EVICT_MS');
    const maxPools = this.appConfig.get('TENANT_DB_MAX_ACTIVE_POOLS');

    for (const [key, entry] of this.pools.entries()) {
      if (now - entry.lastUsedAt > idleLimit) {
        this.pools.delete(key);
        if (entry.dataSource.isInitialized) {
          await entry.dataSource.destroy();
        }
      }
    }

    while (this.pools.size >= maxPools) {
      const oldestKey = this.pools.keys().next().value;
      if (!oldestKey) {
        break;
      }
      const oldest = this.pools.get(oldestKey);
      this.pools.delete(oldestKey);
      if (oldest?.dataSource.isInitialized) {
        await oldest.dataSource.destroy();
      }
    }
  }
}
