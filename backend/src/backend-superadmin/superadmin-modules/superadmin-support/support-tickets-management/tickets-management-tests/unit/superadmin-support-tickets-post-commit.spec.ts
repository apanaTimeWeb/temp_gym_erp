// RESPONSIBILITY: Regression test verifying post-commit support ticket bridge rejections are caught and logged without raw error message leaks.
// FLOW: Jest --runInBand -> verifies runBridgeSafely handles async rejections cleanly.

import { Logger } from '@nestjs/common';

import { SuperadminSupportTicketsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-orchestrator.service';

import type { SuperadminSupportTicketsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-read.repository';
import type { SuperadminSupportTicketsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-write.repository';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

describe('SuperadminSupportTicketsOrchestratorService post-commit safety regression', () => {
  it('catches and logs bridge rejection without unhandled rejection or raw error leak', async () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const svc = new SuperadminSupportTicketsOrchestratorService(
      {} as unknown as MasterDataSourceProvider,
      {} as unknown as UnitOfWorkService,
      {} as unknown as IdempotencyService,
      {} as unknown as TenantContextService,
      {} as unknown as SuperadminSupportTicketsReadRepository,
      {} as unknown as SuperadminSupportTicketsWriteRepository,
      undefined,
    );

    (svc as unknown as {
      runBridgeSafely: (op: string, gymId: string, ticketId: string, task: Promise<unknown>) => void;
    }).runBridgeSafely('syncReplyToTenant', 'gym-1', 'tkt-1', Promise.reject(new Error('sensitive reply body')));

    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('syncReplyToTenant failed gymId=gym-1 ticketId=tkt-1 err=Error'));
    expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('sensitive reply body'));
    warnSpy.mockRestore();
  });
});
