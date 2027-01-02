// RESPONSIBILITY: Regression specs for decidePendingAdvance distinct APPROVED/REJECTED events, stored payment_mode preservation, and safe error mapping.
// FLOW: Jest --runInBand -> verifies REJECT never emits CREATED or posts ledger, APPROVE uses stored payment_mode, and DB errors stay masked.

import { ConflictException, NotFoundException } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { SALARY_ADVANCE_EVENTS } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-constants/admin-finance-salary-advance-management.constants';
import { SalaryAdvanceMutationFailedException } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-exceptions/admin-finance-salary-advance-management.exceptions';
import { AdminFinanceSalaryAdvanceManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-services/admin-finance-salary-advance-management-orchestrator.service';

import type { AdminFinanceSalaryAdvanceManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/admin-finance-salary-advance-management-read.repository';
import type { AdminFinanceSalaryAdvanceManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/admin-finance-salary-advance-management-write.repository';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const STAFF_ID = '33333333-3333-4333-8333-333333333333';
const ADV_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR: AuthenticatedActor = {
  userId: '55555555-5555-4555-8555-555555555555',
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-1',
  permVersion: 1,
};

function makeOrchestrator(query: jest.Mock): {
  svc: AdminFinanceSalaryAdvanceManagementOrchestratorService;
  writeRepo: { postAdvanceLedgerJournal: jest.Mock; recordEventAndAudit: jest.Mock };
} {
  const writeRepo = {
    postAdvanceLedgerJournal: jest.fn().mockResolvedValue('journal-1'),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  };
  const svc = new AdminFinanceSalaryAdvanceManagementOrchestratorService(
    { getGymId: () => GYM_ID, getRequestId: () => 'req-1' } as unknown as TenantContextService,
    { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } as unknown as TenantDataSourceManagerService,
    { execute: jest.fn().mockImplementation(async (_ds: unknown, fn: (s: { manager: { query: jest.Mock }; onAfterCommit: (cb: () => void) => void }) => Promise<unknown>) => fn({ manager: { query }, onAfterCommit: jest.fn() })) } as unknown as UnitOfWorkService,
    { executeOnce: jest.fn().mockImplementation(async (_a: unknown, fn: () => Promise<unknown>) => ({ ...(await fn() as object), replayed: false })) } as unknown as IdempotencyService,
    {} as unknown as AdminFinanceSalaryAdvanceManagementReadRepository,
    writeRepo as unknown as AdminFinanceSalaryAdvanceManagementWriteRepository,
    { buildKey: jest.fn().mockReturnValue('k'), set: jest.fn().mockResolvedValue(undefined) } as unknown as RedisCacheService,
  );
  return { svc, writeRepo };
}

describe('AdminFinanceSalaryAdvanceManagementOrchestratorService.decidePendingAdvance regressions', () => {
  it('APPROVE emits FINANCE.ADVANCE.APPROVED and preserves stored payment_mode', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: ADV_ID, staff_id: STAFF_ID, branch_id: BRANCH_ID, amount_minor: 50000, currency: 'INR', payment_mode: 'CASH', reason: 'Emergency', status: 'PENDING' }])
      .mockResolvedValueOnce([]);
    const { svc, writeRepo } = makeOrchestrator(query);

    await svc.decidePendingAdvance(ACTOR, ADV_ID, 'APPROVE', '66666666-6666-4666-8666-666666666666');
    expect(writeRepo.postAdvanceLedgerJournal).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ paymentMethod: 'CASH', amountMinor: 50000 }));
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ eventName: SALARY_ADVANCE_EVENTS.APPROVED }));
  });

  it('REJECT emits FINANCE.ADVANCE.REJECTED and skips ledger posting', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: ADV_ID, staff_id: STAFF_ID, branch_id: BRANCH_ID, amount_minor: 50000, currency: 'INR', payment_mode: 'UPI', reason: null, status: 'PENDING' }])
      .mockResolvedValueOnce([]);
    const { svc, writeRepo } = makeOrchestrator(query);

    await svc.decidePendingAdvance(ACTOR, ADV_ID, 'REJECT', '66666666-6666-4666-8666-666666666666');
    expect(writeRepo.postAdvanceLedgerJournal).not.toHaveBeenCalled();
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ eventName: SALARY_ADVANCE_EVENTS.REJECTED }));
  });

  it('throws 404 on missing row, 409 on non-PENDING row, and masks unexpected DB errors', async () => {
    const qMissing = jest.fn().mockResolvedValueOnce([]);
    await expect(makeOrchestrator(qMissing).svc.decidePendingAdvance(ACTOR, ADV_ID, 'APPROVE', '66666666-6666-4666-8666-666666666666')).rejects.toThrow(NotFoundException);

    const qDecided = jest.fn().mockResolvedValueOnce([{ id: ADV_ID, status: 'DISBURSED' }]);
    await expect(makeOrchestrator(qDecided).svc.decidePendingAdvance(ACTOR, ADV_ID, 'REJECT', '66666666-6666-4666-8666-666666666666')).rejects.toThrow(ConflictException);

    const qCrash = jest.fn().mockRejectedValueOnce(new Error('PG connection reset'));
    await expect(makeOrchestrator(qCrash).svc.decidePendingAdvance(ACTOR, ADV_ID, 'APPROVE', '66666666-6666-4666-8666-666666666666')).rejects.toThrow(SalaryAdvanceMutationFailedException);
  });
});
