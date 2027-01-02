// RESPONSIBILITY: Unit tests for OutboxRelayWorkerService provisioning filter, single-flight guard, fault isolation, and graceful shutdown.

import { OutboxRelayWorkerService } from '@/infrastructure/workflows/outbox-relay-worker.service';

import type { AppConfigService } from '@/core/config/app-config.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { OutboxRelayService } from '@/infrastructure/workflows/outbox-relay.service';

function buildDeps(overrides: {
  enabled?: boolean;
  intervalMs?: number;
  dbRows?: Array<{ db_name?: unknown }>;
} = {}): {
  worker: OutboxRelayWorkerService;
  masterQuery: jest.Mock;
  getTenantDataSource: jest.Mock;
  relayPendingEvents: jest.Mock;
} {
  const appConfig = {
    get: jest.fn((key: string) => {
      if (key === 'OUTBOX_WORKER_ENABLED') return overrides.enabled ?? false;
      if (key === 'OUTBOX_WORKER_INTERVAL_MS') return overrides.intervalMs ?? 5000;
      return undefined;
    }),
  } as unknown as AppConfigService;

  const masterQuery = jest.fn().mockResolvedValue(overrides.dbRows ?? []);
  const masterDs = { name: 'master', query: masterQuery };
  const masterDb = {
    getDataSource: jest.fn().mockResolvedValue(masterDs),
  } as unknown as MasterDataSourceProvider;

  const getTenantDataSource = jest.fn(async (dbName: string) => ({ name: dbName }));
  const tenantDbManager = { getTenantDataSource } as unknown as TenantDataSourceManagerService;

  const relayPendingEvents = jest.fn().mockResolvedValue({ scanned: 1, published: 1, failed: 0 });
  const outboxRelay = { relayPendingEvents } as unknown as OutboxRelayService;

  return {
    worker: new OutboxRelayWorkerService(appConfig, masterDb, tenantDbManager, outboxRelay),
    masterQuery,
    getTenantDataSource,
    relayPendingEvents,
  };
}

describe('OutboxRelayWorkerService', () => {
  it('stays disabled when OUTBOX_WORKER_ENABLED is false', () => {
    const spy = jest.spyOn(global, 'setInterval');
    const { worker } = buildDeps({ enabled: false });
    worker.onModuleInit();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('filters provisioned active gyms, skips invalid db names, and isolates master/tenant errors', async () => {
    const { worker, masterQuery, getTenantDataSource, relayPendingEvents } = buildDeps({
      dbRows: [
        { db_name: 'bad;sql' },
        { db_name: 'sg_tenant_fail' },
        { db_name: 'sg_tenant_ok' },
      ],
    });
    relayPendingEvents
      .mockRejectedValueOnce(new Error('master redis blip'))
      .mockResolvedValueOnce({ scanned: 2, published: 2, failed: 0 });
    getTenantDataSource
      .mockRejectedValueOnce(new Error('tenant offline'))
      .mockResolvedValueOnce({ name: 'sg_tenant_ok' });

    const res = await worker.runOnce(25);
    expect(String(masterQuery.mock.calls[0]?.[0])).toContain(`"provisioning_status" = 'ACTIVE'`);
    expect(getTenantDataSource).not.toHaveBeenCalledWith('bad;sql');
    expect(res.master).toEqual({ scanned: 0, published: 0, failed: 0 });
    expect(res.tenants).toEqual([
      { dbName: 'sg_tenant_ok', summary: { scanned: 2, published: 2, failed: 0 } },
    ]);
  });

  it('enforces single-flight guard and stops after onModuleDestroy', async () => {
    const { worker, relayPendingEvents } = buildDeps({ dbRows: [{ db_name: 'sg_tenant_a' }] });
    let release!: () => void;
    relayPendingEvents.mockImplementationOnce(
      () => new Promise((resolve) => { release = () => resolve({ scanned: 1, published: 1, failed: 0 }); }),
    );

    const first = worker.runOnce();
    await Promise.resolve();
    const overlapping = await worker.runOnce();
    expect(overlapping).toEqual({ master: { scanned: 0, published: 0, failed: 0 }, tenants: [] });
    release();
    await first;

    worker.onModuleDestroy();
    const afterStop = await worker.runOnce();
    expect(afterStop).toEqual({ master: { scanned: 0, published: 0, failed: 0 }, tenants: [] });
  });
});
