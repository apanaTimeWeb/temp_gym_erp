// RESPONSIBILITY: 3-slot standalone DI harness for security-audit-logs-explorer unit tests (Rule 113).
// FLOW: Spec -> buildAuditLogsHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminSecurityAuditLogsExplorerQueryController } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-controllers/admin-security-audit-logs-explorer-query.controller';
import { AdminSecurityAuditLogsExplorerReadRepository } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-repositories/admin-security-audit-logs-explorer-read.repository';
import { AdminSecurityAuditLogsExplorerQueryService } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-services/admin-security-audit-logs-explorer-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface AuditLogsHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminSecurityAuditLogsExplorerQueryController;
  readonly service: AdminSecurityAuditLogsExplorerQueryService;
  readonly readRepo: jest.Mocked<AdminSecurityAuditLogsExplorerReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildAuditLogsHarness(): Promise<AuditLogsHarness> {
  const readRepo = {
    fetchPage: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
    findById: jest.fn().mockResolvedValue(null),
    fetchKpis: jest.fn().mockResolvedValue({ totalLogs: 0, actionsToday: 0, uniqueActors: 0, criticalEvents: 0 }),
    listActors: jest.fn().mockResolvedValue([]),
  } as unknown as jest.Mocked<AdminSecurityAuditLogsExplorerReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminSecurityAuditLogsExplorerQueryController],
    providers: [
      AdminSecurityAuditLogsExplorerQueryService,
      { provide: AdminSecurityAuditLogsExplorerReadRepository, useValue: readRepo },
      { provide: TenantContextService, useValue: { getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', getRequestId: () => 'req-aud-1' } },
      { provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminSecurityAuditLogsExplorerQueryController),
    service: moduleRef.get(AdminSecurityAuditLogsExplorerQueryService),
    readRepo,
    redisCache,
  };
}
