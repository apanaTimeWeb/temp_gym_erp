// RESPONSIBILITY: Regression test ensuring post-commit broadcast bridge rejections are caught and logged without leaking error details.
// FLOW: Jest --runInBand -> verifies queueRecipientDelivery handles bridge rejection safely onAfterCommit.

import { Logger } from '@nestjs/common';

import { SuperadminBroadcastsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-orchestrator.service';

import type { SuperadminBroadcastsDeliveryRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-delivery.repository';
import type { SuperadminBroadcastsLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-lifecycle.repository';
import type { SuperadminBroadcastsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-write.repository';
import type { SuperadminBroadcastsBridgeService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-bridge.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

describe('SuperadminBroadcastsOrchestratorService post-commit safety regression', () => {
  it('catches and logs bridge rejection without unhandled rejection or raw error message leak', async () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const afterCommitCallbacks: Array<() => void> = [];
    const deliveryRepo = {
      queueDelivery: jest.fn().mockResolvedValue({
        alreadyQueued: false,
        broadcast: {
          id: 'b-1', title: 'Maintenance', body: 'Window tonight', channel: 'IN_APP', audience: 'ALL', status: 'SENT',
          target_gym_ids: [], active_gyms_count: 1, delivered_count: 0, failed_count: 0,
          created_at: new Date(), updated_at: new Date(),
        },
        delivery: {
          id: 'd-1', broadcast_id: 'b-1', recipient_id: 'g-1', delivery_status: 'PENDING',
          queued_at: new Date(), created_at: new Date(), updated_at: new Date(),
        },
      }),
    };
    const bridge = {
      publishBroadcastToTenant: jest.fn().mockRejectedValue(new Error('SQL secret leak')),
    };
    const svc = new SuperadminBroadcastsOrchestratorService(
      { getDataSource: jest.fn().mockResolvedValue({}) } as unknown as MasterDataSourceProvider,
      {
        execute: jest.fn().mockImplementation(async (_ds: unknown, fn: (s: { manager: unknown; onAfterCommit: (cb: () => void) => void }) => Promise<unknown>) =>
          fn({ manager: {}, onAfterCommit: (cb) => afterCommitCallbacks.push(cb) }),
        ),
      } as unknown as UnitOfWorkService,
      { executeOnce: jest.fn().mockImplementation(async (_a: unknown, fn: () => Promise<unknown>) => ({ ...(await fn() as object), replayed: false })) } as unknown as IdempotencyService,
      {} as unknown as SuperadminBroadcastsWriteRepository,
      {} as unknown as SuperadminBroadcastsLifecycleRepository,
      deliveryRepo as unknown as SuperadminBroadcastsDeliveryRepository,
      bridge as unknown as SuperadminBroadcastsBridgeService,
    );

    const out = await svc.queueRecipientDelivery('actor-1', 'b-1', 'g-1', 'k-1');
    expect(out.statusCode).toBe(200);
    for (const cb of afterCommitCallbacks) cb();
    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Broadcast bridge delivery failed broadcastId=b-1 gymId=g-1 err=Error'));
    expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('SQL secret leak'));
    warnSpy.mockRestore();
  });
});
