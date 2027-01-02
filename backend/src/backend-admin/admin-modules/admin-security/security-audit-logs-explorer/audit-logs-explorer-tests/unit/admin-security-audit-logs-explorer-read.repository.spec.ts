// RESPONSIBILITY: Regression tests ensuring TENANT_DB audit log failures propagate instead of masquerading as 404/0/empty arrays (Rule 03).
// FLOW: Jest --runInBand -> verifies findById, fetchKpis, and listActors surface TENANT_DB errors so query service returns safe 500 without caching zeros.

import { AdminSecurityAuditLogsExplorerReadRepository } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-repositories/admin-security-audit-logs-explorer-read.repository';

import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const LOG_ID = '22222222-2222-4222-8222-222222222222';

function makeRunner(queryImpl: jest.Mock): { connect: jest.Mock; query: jest.Mock; release: jest.Mock } {
  return {
    connect: jest.fn().mockResolvedValue(undefined),
    query: queryImpl,
    release: jest.fn().mockResolvedValue(undefined),
  };
}

function makeRepo(masterRows: unknown[], tenantShouldFail: boolean): AdminSecurityAuditLogsExplorerReadRepository {
  const masterRunner = makeRunner(
    jest.fn().mockImplementation(async (sql: string) => {
      if (sql.includes('statement_timeout')) return [];
      return masterRows;
    }),
  );
  const tenantRunner = makeRunner(
    jest.fn().mockImplementation(async (sql: string) => {
      if (sql.includes('statement_timeout')) return [];
      if (tenantShouldFail) throw new Error('TENANT_DB offline');
      return [];
    }),
  );
  const masterDb = {
    getDataSource: jest.fn().mockResolvedValue({ createQueryRunner: () => masterRunner }),
  } as unknown as MasterDataSourceProvider;
  const tenantDb = {
    getCurrentTenantDataSource: jest.fn().mockResolvedValue({ createQueryRunner: () => tenantRunner }),
  } as unknown as TenantDataSourceManagerService;
  return new AdminSecurityAuditLogsExplorerReadRepository(masterDb, tenantDb);
}

describe('AdminSecurityAuditLogsExplorerReadRepository regressions (Rule 03)', () => {
  it('propagates TENANT_DB failure on findById instead of returning null (false 404)', async () => {
    const repo = makeRepo([], true);
    await expect(repo.findById(GYM_ID, LOG_ID)).rejects.toThrow('TENANT_DB offline');
  });

  it('propagates TENANT_DB failure on fetchKpis instead of returning zero KPIs', async () => {
    const repo = makeRepo([{ total_logs: 2, actions_today: 1, unique_actors: 1, critical_events: 1 }], true);
    await expect(repo.fetchKpis(GYM_ID)).rejects.toThrow('TENANT_DB offline');
  });

  it('propagates TENANT_DB failure on listActors instead of returning empty array', async () => {
    const repo = makeRepo([{ actor_id: 'actor-1' }], true);
    await expect(repo.listActors(GYM_ID)).rejects.toThrow('TENANT_DB offline');
  });
});
