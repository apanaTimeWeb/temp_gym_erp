// RESPONSIBILITY: Offline 5-slot DI harness for unit-testing gyms-health-alerts-monitoring controllers/services without live DB/Redis.
// FLOW: Jest spec -> createHealthAlertsHarness() -> stubs core services (per-call local hooks) and split repos.

import { AdminGymsHealthAlertsMonitoringCommandController } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-controllers/admin-gyms-health-alerts-monitoring-command.controller';
import { AdminGymsHealthAlertsMonitoringQueryController } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-controllers/admin-gyms-health-alerts-monitoring-query.controller';
import { AdminGymsHealthAlertsMonitoringReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/admin-gyms-health-alerts-monitoring-read.repository';
import { AdminGymsHealthAlertsMonitoringWriteRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/admin-gyms-health-alerts-monitoring-write.repository';
import {
  GymHealthAlertSeverity,
  GymHealthAlertStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';
import { AdminGymsHealthAlertsMonitoringOrchestratorService } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-services/admin-gyms-health-alerts-monitoring-orchestrator.service';
import { AdminGymsHealthAlertsMonitoringQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-services/admin-gyms-health-alerts-monitoring-query.service';

import type {
  GymHealthAlertAuditEventInput,
  GymHealthAlertLockedRow,
  GymHealthAlertRawRow,
  GymHealthAlertsListFilter,
  GymHealthAlertSummaryRawRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-types/admin-gyms-health-alerts-monitoring.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyResult, IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';
import type { DataSource, EntityManager } from 'typeorm';

export interface HealthAlertsHarness {
  readonly queryController: AdminGymsHealthAlertsMonitoringQueryController;
  readonly commandController: AdminGymsHealthAlertsMonitoringCommandController;
  readonly queryService: AdminGymsHealthAlertsMonitoringQueryService;
  readonly orchestrator: AdminGymsHealthAlertsMonitoringOrchestratorService;
  readonly readRepo: {
    findAlerts: jest.Mock<Promise<{ rows: GymHealthAlertRawRow[]; total: number }>, [GymHealthAlertsListFilter]>;
    fetchSummary: jest.Mock<Promise<GymHealthAlertSummaryRawRow | undefined>, [string, string | null]>;
  };
  readonly writeRepo: {
    lockByIdForGym: jest.Mock<Promise<GymHealthAlertLockedRow | null>, [EntityManager, string, string]>;
    markResolved: jest.Mock<Promise<boolean>, [EntityManager, string, string, string]>;
    recordEventAndAudit: jest.Mock<Promise<void>, [EntityManager, GymHealthAlertAuditEventInput]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
  readonly eventsAndAudits: GymHealthAlertAuditEventInput[];
  readonly cacheStore: Map<string, unknown>;
}

export function createHealthAlertsHarness(gymId: string, requestId: string): HealthAlertsHarness {
  const cacheStore = new Map<string, unknown>();
  const replayCache = new Map<string, IdempotencyResult<Record<string, unknown>>>();
  const eventsAndAudits: GymHealthAlertAuditEventInput[] = [];

  const tenantContext = {
    getGymId: jest.fn(() => gymId),
    getRequestId: jest.fn(() => requestId),
  } as unknown as TenantContextService;

  const tenantDbManager = {
    getCurrentTenantDataSource: jest.fn(async () => ({}) as DataSource),
  } as unknown as TenantDataSourceManagerService;

  const unitOfWork = {
    execute: jest.fn(async <T>(_ds: DataSource, work: (s: { manager: EntityManager; onAfterCommit: (fn: () => Promise<void>) => void }) => Promise<T>): Promise<T> => {
      const hooks: Array<() => Promise<void>> = [];
      const result = await work({
        manager: {} as EntityManager,
        onAfterCommit: (fn: () => Promise<void>) => { hooks.push(fn); },
      });
      for (const hook of hooks) await hook();
      return result;
    }),
  } as unknown as UnitOfWorkService;

  const executeOnce = jest.fn(async <T extends Record<string, unknown>>(
    opts: { idempotencyKey?: string; endpoint: string; tenantScope: string },
    work: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<IdempotencyResult<T>> => {
    const cacheKey = opts.idempotencyKey ? `${opts.tenantScope}:${opts.endpoint}:${opts.idempotencyKey}` : null;
    if (cacheKey && replayCache.has(cacheKey)) {
      const cached = replayCache.get(cacheKey)!;
      return { statusCode: cached.statusCode, body: cached.body as T, replayed: true };
    }
    const produced = await work();
    const stored: IdempotencyResult<T> = { statusCode: produced.statusCode, body: produced.body, replayed: false };
    if (cacheKey) replayCache.set(cacheKey, stored as IdempotencyResult<Record<string, unknown>>);
    return stored;
  });

  const redisCache = {
    buildKey: jest.fn<string, [string, string, string]>((ns, scope, key) => `${ns}:${scope}:${key}`),
    get: jest.fn<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>(async (key) => (
      cacheStore.has(key) ? { status: 'HIT', value: cacheStore.get(key) } : { status: 'MISS', value: null }
    )),
    set: jest.fn<Promise<void>, [string, unknown, number]>(async (key, value) => { cacheStore.set(key, value); }),
  };

  const readRepo = {
    findAlerts: jest.fn<Promise<{ rows: GymHealthAlertRawRow[]; total: number }>, [GymHealthAlertsListFilter]>(async () => ({ rows: [], total: 0 })),
    fetchSummary: jest.fn<Promise<GymHealthAlertSummaryRawRow | undefined>, [string, string | null]>(async () => ({
      total_alerts: 0, critical_alerts: 0, warning_alerts: 0, info_alerts: 0,
    })),
  };

  const writeRepo = {
    lockByIdForGym: jest.fn<Promise<GymHealthAlertLockedRow | null>, [EntityManager, string, string]>(async () => ({
      id: '33333333-0000-4000-8000-000000000001',
      branch_id: '11111111-1111-4111-8111-111111111111',
      status: GymHealthAlertStatus.OPEN,
      severity: GymHealthAlertSeverity.CRITICAL,
      alert_type: 'LOW_ATTENDANCE',
    })),
    markResolved: jest.fn<Promise<boolean>, [EntityManager, string, string, string]>(async () => true),
    recordEventAndAudit: jest.fn<Promise<void>, [EntityManager, GymHealthAlertAuditEventInput]>(async (_m, input) => {
      eventsAndAudits.push(input);
    }),
  };

  const queryService = new AdminGymsHealthAlertsMonitoringQueryService(
    tenantContext,
    readRepo as unknown as AdminGymsHealthAlertsMonitoringReadRepository,
    redisCache as unknown as RedisCacheService,
  );
  const orchestrator = new AdminGymsHealthAlertsMonitoringOrchestratorService(
    tenantContext,
    tenantDbManager,
    unitOfWork,
    { executeOnce } as unknown as IdempotencyService,
    writeRepo as unknown as AdminGymsHealthAlertsMonitoringWriteRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminGymsHealthAlertsMonitoringQueryController(queryService),
    commandController: new AdminGymsHealthAlertsMonitoringCommandController(orchestrator),
    queryService,
    orchestrator,
    readRepo,
    writeRepo,
    redisCache,
    eventsAndAudits,
    cacheStore,
  };
}
