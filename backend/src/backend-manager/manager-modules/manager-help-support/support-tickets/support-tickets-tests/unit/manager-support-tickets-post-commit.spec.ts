// RESPONSIBILITY: Regression tests verifying post-commit bridge rejections and cache invalidation errors are caught and logged without PII.
// FLOW: Jest --runInBand -> verifies runBridgeSafely and invalidateStatsCache prevent unhandled promise rejections.

import { Logger } from '@nestjs/common';

import { ManagerSupportTicketsOrchestratorService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-orchestrator.service';

import type { ManagerSupportTicketsReadRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-read.repository';
import type { ManagerSupportTicketsWriteRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-write.repository';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

function makeService(redisSet: jest.Mock): ManagerSupportTicketsOrchestratorService {
  return new ManagerSupportTicketsOrchestratorService(
    {} as unknown as TenantContextService,
    {} as unknown as TenantDataSourceManagerService,
    {} as unknown as UnitOfWorkService,
    {} as unknown as IdempotencyService,
    { buildKey: jest.fn().mockReturnValue('k'), set: redisSet } as unknown as RedisCacheService,
    {} as unknown as ManagerSupportTicketsReadRepository,
    {} as unknown as ManagerSupportTicketsWriteRepository,
    undefined,
  );
}

describe('ManagerSupportTicketsOrchestratorService post-commit safety regressions', () => {
  it('catches and logs bridge rejection without unhandled rejection or raw error message leak', async () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const svc = makeService(jest.fn().mockResolvedValue(undefined));

    (svc as unknown as {
      runBridgeSafely: (op: string, gymId: string, ticket: string, task: Promise<unknown>) => void;
    }).runBridgeSafely('mirrorCreatedTicket', 'gym-1', 'TKT-101', Promise.reject(new Error('sensitive body leak')));

    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('mirrorCreatedTicket failed gymId=gym-1 ticket=TKT-101 err=Error'));
    expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('sensitive body leak'));
    warnSpy.mockRestore();
  });

  it('catches and logs Redis cache invalidation failure post-commit', async () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const svc = makeService(jest.fn().mockRejectedValue(new Error('Redis down')));

    await (svc as unknown as {
      invalidateStatsCache: (gymId: string, branchId: string) => Promise<void>;
    }).invalidateStatsCache('gym-1', 'branch-1');

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('cache invalidation failed gymId=gym-1 branchId=branch-1 err=Error'));
    warnSpy.mockRestore();
  });
});
