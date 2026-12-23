// RESPONSIBILITY: Manages the single central MASTER_DB TypeORM DataSource lifecycle with graceful shutdown (Rules 25, 39, 63).
// FLOW: DatabaseConfig -> MasterDataSourceProvider -> repositories querying MASTER_GLOBAL / PLATFORM_SCOPED tables.

import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

import { DataSource } from 'typeorm';

import { DatabaseConfig } from '@/infrastructure/config/database.config';

/**
 * Owns the singleton MASTER_DB connection pool (never used for tenant-scoped business queries).
 */
@Injectable()
export class MasterDataSourceProvider implements OnModuleDestroy {
  private readonly logger = new Logger(MasterDataSourceProvider.name);
  private dataSource: DataSource | null = null;
  private initPromise: Promise<DataSource> | null = null;

  constructor(private readonly databaseConfig: DatabaseConfig) {}

  /**
   * Lazily initializes and returns the singleton MASTER_DB DataSource.
   * Deduplicates concurrent startup initialization calls.
   */
  async getDataSource(): Promise<DataSource> {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (!this.initPromise) {
      this.initPromise = this.initialize().finally(() => {
        this.initPromise = null;
      });
    }
    return this.initPromise;
  }

  /**
   * Lightweight readiness probe verifying MASTER_DB connectivity without throwing.
   */
  async checkHealth(): Promise<{ healthy: boolean; detail: string }> {
    try {
      const ds = await this.getDataSource();
      await ds.query('SELECT 1');
      return { healthy: true, detail: 'MASTER_DB reachable' };
    } catch {
      return { healthy: false, detail: 'MASTER_DB unreachable' };
    }
  }

  /**
   * Closes the MASTER_DB connection pool gracefully on SIGINT/SIGTERM (Rule 25).
   */
  async onModuleDestroy(): Promise<void> {
    if (this.dataSource?.isInitialized) {
      await this.dataSource.destroy();
      this.dataSource = null;
      this.logger.log('MASTER_DB DataSource closed gracefully.');
    }
  }

  private async initialize(): Promise<DataSource> {
    const ds = new DataSource(this.databaseConfig.buildMasterDataSourceOptions());
    await ds.initialize();
    this.dataSource = ds;
    this.logger.log('MASTER_DB DataSource initialized.');
    return ds;
  }
}
