// RESPONSIBILITY: Regression tests verifying leave-requests resolve branch/tenant IANA timezone instead of hardcoded Asia/Kolkata.
// FLOW: Jest --runInBand -> verifies America/New_York / Europe/London timezone precedence and midnight boundary past-date check.

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TrainerLeaveInvalidDateRangeException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-exceptions/trainer-operations-leave-requests.exceptions';
import { TrainerLeaveReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-read.repository';
import { TrainerLeaveOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-services/trainer-operations-leave-requests-orchestrator.service';

import type { TrainerLeaveWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-write.repository';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const STAFF_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444444444',
  role: UserRole.TRAINER,
  deviceSessionId: 'sess-1',
  permVersion: 1,
};

describe('trainer-operations-leave-requests timezone regressions', () => {
  it('resolves branch timezone first, then tenant_settings, then Asia/Kolkata fallback', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ timezone: 'America/New_York' }])
      .mockResolvedValueOnce([{ timezone: 'Bad/Zone' }])
      .mockResolvedValueOnce([{ business_timezone: 'Europe/London' }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    const repo = new TrainerLeaveReadRepository({
      getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager: { query } }),
    } as unknown as TenantDataSourceManagerService);

    expect(await repo.findTenantTimezone(GYM_ID, BRANCH_ID)).toBe('America/New_York');
    expect(await repo.findTenantTimezone(GYM_ID, BRANCH_ID)).toBe('Europe/London');
    expect(await repo.findTenantTimezone(GYM_ID, BRANCH_ID)).toBe('Asia/Kolkata');
  });

  it('uses resolved branch timezone for past-date boundary validation (IST next-day vs NY same-day)', async () => {
    // 2027-01-10T22:00:00Z is 2027-01-11 in IST, but still 2027-01-10 in America/New_York.
    jest.useFakeTimers().setSystemTime(new Date('2027-01-10T22:00:00.000Z'));
    try {
      const readRepo = {
        findTrainerStaffByUserId: jest.fn().mockResolvedValue({ id: STAFF_ID, primary_branch_id: BRANCH_ID }),
        findTenantTimezone: jest.fn().mockResolvedValue('America/New_York'),
        hasOverlappingLeave: jest.fn().mockResolvedValue(false),
      } as unknown as TrainerLeaveReadRepository;
      const writeRepo = {
        lockTrainerStaffRow: jest.fn().mockResolvedValue(undefined),
        insertLeave: jest.fn().mockResolvedValue({
          id: '55555555-5555-4555-8555-555555555555',
          staff_id: STAFF_ID,
          start_date: '2027-01-10',
          end_date: '2027-01-10',
          reason: 'Family event',
          status: 'PENDING',
          created_at: new Date('2027-01-10T22:00:00.000Z'),
        }),
        recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
      } as unknown as TrainerLeaveWriteRepository;
      const svc = new TrainerLeaveOrchestratorService(
        { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } as unknown as TenantDataSourceManagerService,
        { getGymId: () => GYM_ID, getTenantScope: () => ({ gymId: GYM_ID, branchId: BRANCH_ID }), getRequestId: () => 'req-1' } as unknown as TenantContextService,
        { execute: jest.fn().mockImplementation(async (_ds: unknown, fn: (s: { manager: unknown }) => Promise<unknown>) => fn({ manager: {} })) } as unknown as UnitOfWorkService,
        { executeOnce: jest.fn().mockImplementation(async (_a: unknown, fn: () => Promise<unknown>) => ({ ...(await fn() as object), replayed: false })) } as unknown as IdempotencyService,
        readRepo,
        writeRepo,
      );

      // Same-day in NY succeeds; 2027-01-09 fails.
      const ok = await svc.createLeaveRequest(ACTOR, { startDate: '2027-01-10', endDate: '2027-01-10', leaveType: 'Casual Leave', reason: 'Family event' }, 'k1');
      expect(ok.statusCode).toBe(201);
      await expect(
        svc.createLeaveRequest(ACTOR, { startDate: '2027-01-09', endDate: '2027-01-09', leaveType: 'Casual Leave', reason: 'Family event' }, 'k2'),
      ).rejects.toThrow(TrainerLeaveInvalidDateRangeException);
    } finally {
      jest.useRealTimers();
    }
  });
});
