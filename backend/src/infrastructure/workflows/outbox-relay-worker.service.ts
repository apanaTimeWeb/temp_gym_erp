// RESPONSIBILITY: Scheduled single-flight polling worker draining PENDING events_outbox rows across MASTER_DB and active TENANT_DBs via OutboxRelayService.
// FLOW: OnModuleInit (when OUTBOX_WORKER_ENABLED=true) -> interval tick -> OutboxRelayService.relayPendingEvents(ds).

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

import { AppConfigService } from '@/core/config/app-config.service';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import {
  OutboxRelayService,
  type OutboxRelaySummary,
} from '@/infrastructure/workflows/outbox-relay.service';

export interface OutboxWorkerPassResult {
  readonly master: OutboxRelaySummary;
  readonly tenants: ReadonlyArray<{ readonly dbName: string; readonly summary: OutboxRelaySummary }>;
}

const DB_NAME_PATTERN = /^[a-z][a-z0-9_]{2,62}$/;

/**
 * Env-gated background worker executing OutboxRelayService safely with single-flight protection.
 * Call `runOnce()` directly from unit tests or manual ops triggers.
 */
@Injectable()
export class OutboxRelayWorkerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxRelayWorkerService.name);
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private stopped = false;

  constructor(
    private readonly appConfig: AppConfigService,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly outboxRelay: OutboxRelayService,
  ) {}

  onModuleInit(): void {
    this.stopped = false;
    if (!this.appConfig.get('OUTBOX_WORKER_ENABLED')) {
      this.logger.log('OutboxRelayWorkerService disabled (set OUTBOX_WORKER_ENABLED=true to enable polling).');
      return;
    }
    const intervalMs = Math.max(1_000, this.appConfig.get('OUTBOX_WORKER_INTERVAL_MS'));
    this.timer = setInterval(() => {
      if (this.stopped) return;
      void this.runOnce().catch((err: unknown) => {
        this.logger.error(`Outbox worker tick failed err=${err instanceof Error ? err.name : 'unknown'}`);
      });
    }, intervalMs);
    this.timer.unref();
    this.logger.log(`OutboxRelayWorkerService started intervalMs=${intervalMs}`);
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Runs a single non-overlapping relay pass over MASTER_DB and distinct active, provisioned tenant databases. */
  async runOnce(batchSize = 50): Promise<OutboxWorkerPassResult> {
    if (this.isRunning || this.stopped) {
      return { master: { scanned: 0, published: 0, failed: 0 }, tenants: [] };
    }
    this.isRunning = true;
    try {
      const masterDs = await this.masterDb.getDataSource();
      let master: OutboxRelaySummary = { scanned: 0, published: 0, failed: 0 };
      try {
        master = await this.outboxRelay.relayPendingEvents(masterDs, batchSize);
      } catch (err) {
        this.logger.warn(`Outbox master relay failed err=${err instanceof Error ? err.name : 'unknown'}`);
      }

      if (this.stopped) return { master, tenants: [] };

      const dbRows = (await masterDs.query(
        `SELECT DISTINCT "db_name"
         FROM "platform_gyms"
         WHERE "deleted_at" IS NULL
           AND "access_status" = 'ACTIVE'::"platform_gyms_access_status_enum"
           AND "provisioning_status" = 'ACTIVE'::"platform_gyms_provisioning_status_enum"
         ORDER BY "db_name" ASC`,
      )) as Array<{ db_name?: unknown }>;

      const tenants: Array<{ dbName: string; summary: OutboxRelaySummary }> = [];
      for (const row of dbRows) {
        if (this.stopped) break;
        const dbName = typeof row.db_name === 'string' ? row.db_name : '';
        if (!DB_NAME_PATTERN.test(dbName)) continue;
        try {
          const tenantDs = await this.tenantDbManager.getTenantDataSource(dbName);
          const summary = await this.outboxRelay.relayPendingEvents(tenantDs, batchSize);
          tenants.push({ dbName, summary });
        } catch (err) {
          this.logger.warn(`Outbox tenant relay skipped db=${dbName} err=${err instanceof Error ? err.name : 'unknown'}`);
        }
      }
      return { master, tenants };
    } finally {
      this.isRunning = false;
    }
  }
}
