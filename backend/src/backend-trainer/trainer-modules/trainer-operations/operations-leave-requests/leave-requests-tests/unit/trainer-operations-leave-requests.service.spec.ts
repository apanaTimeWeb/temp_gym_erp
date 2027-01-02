// RESPONSIBILITY: Unit tests for trainer leave listing, creation, overlap guard, XSS strip, and 404/403/409 soft-withdraw (Rule 32).
// FLOW: Jest -> mocked ReadRepo/WriteRepo/UoW/Idempotency -> real QueryService & OrchestratorService.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  TrainerLeaveCannotWithdrawException,
  TrainerLeaveForbiddenException,
  TrainerLeaveInvalidDateRangeException,
  TrainerLeaveNotFoundException,
  TrainerLeaveOverlapException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-exceptions/trainer-operations-leave-requests.exceptions';
import { TrainerLeaveReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-read.repository';
import { TrainerLeaveWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-write.repository';
import { TrainerLeaveOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-services/trainer-operations-leave-requests-orchestrator.service';
import { TrainerLeaveQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-services/trainer-operations-leave-requests-query.service';

import type { RawTrainerLeaveRow } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '11111111-1111-4111-8111-111111111112';
const STAFF_ID = '22222222-2222-4222-8222-222222222201';
const OTHER_STAFF_ID = '22222222-2222-4222-8222-222222222299';
const LEAVE_ID = '66666666-6666-4666-8666-666666666601';
const ACTOR: AuthenticatedActor = { userId: '99999999-9999-4999-8999-999999999901', role: UserRole.TRAINER, deviceSessionId: 'dev-1', permVersion: 1 };
const SAMPLE_LEAVE: RawTrainerLeaveRow = {
  id: LEAVE_ID,
  staff_id: STAFF_ID,
  start_date: '2026-12-30',
  end_date: '2026-12-31',
  reason: 'Family function out of town',
  status: 'PENDING',
  created_at: '2026-12-28T06:00:00.000Z',
};

function makeDeps(): {
  readRepo: jest.Mocked<TrainerLeaveReadRepository>;
  writeRepo: jest.Mocked<TrainerLeaveWriteRepository>;
  queryService: TrainerLeaveQueryService;
  orchestrator: TrainerLeaveOrchestratorService;
} {
  const tenantContext = { getGymId: () => GYM_ID, getTenantScope: () => ({ gymId: GYM_ID, branchId: BRANCH_ID }), getRequestId: () => 'req-1' };
  const manager = {};
  const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager }) };
  const unitOfWork = { execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown }) => Promise<unknown>) => work({ manager })) };
  const idempotency = { executeOnce: jest.fn(async (_in: unknown, handler: () => Promise<{ statusCode: number; body: unknown }>) => ({ ...(await handler()), replayed: false })) };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn().mockResolvedValue({ id: STAFF_ID, primary_branch_id: BRANCH_ID }),
    findTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    findLeavesPage: jest.fn().mockResolvedValue({ rows: [SAMPLE_LEAVE], total: 1 }),
    hasOverlappingLeave: jest.fn().mockResolvedValue(false),
    findLeaveByIdForGym: jest.fn(),
  } as unknown as jest.Mocked<TrainerLeaveReadRepository>;
  const writeRepo = {
    lockTrainerStaffRow: jest.fn().mockResolvedValue(undefined),
    insertLeave: jest.fn().mockResolvedValue(SAMPLE_LEAVE),
    softWithdrawPendingLeave: jest.fn().mockResolvedValue({ id: LEAVE_ID }),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<TrainerLeaveWriteRepository>;
  return {
    readRepo,
    writeRepo,
    queryService: new TrainerLeaveQueryService(tenantContext as never, readRepo),
    orchestrator: new TrainerLeaveOrchestratorService(tenantDbManager as never, tenantContext as never, unitOfWork as never, idempotency as never, readRepo, writeRepo),
  };
}

describe('TrainerLeave Services', () => {
  it('lists paginated leave requests with inclusive totalDays and PaginationMeta', async () => {
    const { queryService } = makeDeps();
    const res = await queryService.listLeaves(ACTOR, { page: 1, limit: 20, format: 'json' });
    expect(res.data[0]?.totalDays).toBe(2);
    expect(res.data[0]?.leaveType).toBe('Other');
    expect(res.meta.totalPages).toBe(1);
  });

  it('creates leave request with sanitized reason, omits raw reason from outbox/audit, and rejects overlap/invalid range', async () => {
    const { orchestrator, readRepo, writeRepo } = makeDeps();
    const res = await orchestrator.createLeaveRequest(ACTOR, { startDate: '2026-12-30', endDate: '2026-12-31', reason: '<b>Medical</b> rest needed', leaveType: 'Sick Leave' }, 'idem-1');
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(writeRepo.lockTrainerStaffRow).toHaveBeenCalledTimes(1);
    expect(res.body.data.leaveType).toBe('Sick Leave');
    expect(writeRepo.insertLeave).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ reason: 'Medical rest needed' }));
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ payload: expect.not.objectContaining({ reason: expect.anything() }) }));

    await expect(orchestrator.createLeaveRequest(ACTOR, { startDate: '2026-12-31', endDate: '2026-12-30', reason: 'Invalid date order', leaveType: 'Other' }, 'idem-2')).rejects.toThrow(TrainerLeaveInvalidDateRangeException);
    readRepo.hasOverlappingLeave.mockResolvedValueOnce(true);
    await expect(orchestrator.createLeaveRequest(ACTOR, { startDate: '2027-01-10', endDate: '2027-01-11', reason: 'Duplicate leave range', leaveType: 'Casual Leave' }, 'idem-3')).rejects.toThrow(TrainerLeaveOverlapException);
  });

  it('disambiguates 404/403/409 and soft-withdraws PENDING leave returning data=null', async () => {
    const { orchestrator, readRepo, writeRepo } = makeDeps();
    readRepo.findLeaveByIdForGym.mockResolvedValueOnce(null);
    await expect(orchestrator.withdrawLeaveRequest(ACTOR, LEAVE_ID, 'idem-4')).rejects.toThrow(TrainerLeaveNotFoundException);
    readRepo.findLeaveByIdForGym.mockResolvedValueOnce({ ...SAMPLE_LEAVE, staff_id: OTHER_STAFF_ID });
    await expect(orchestrator.withdrawLeaveRequest(ACTOR, LEAVE_ID, 'idem-5')).rejects.toThrow(TrainerLeaveForbiddenException);
    readRepo.findLeaveByIdForGym.mockResolvedValueOnce({ ...SAMPLE_LEAVE, status: 'APPROVED' });
    await expect(orchestrator.withdrawLeaveRequest(ACTOR, LEAVE_ID, 'idem-6')).rejects.toThrow(TrainerLeaveCannotWithdrawException);

    readRepo.findLeaveByIdForGym.mockResolvedValueOnce(SAMPLE_LEAVE);
    const res = await orchestrator.withdrawLeaveRequest(ACTOR, LEAVE_ID, 'idem-7');
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data).toBeNull();
    expect(writeRepo.softWithdrawPendingLeave).toHaveBeenCalledTimes(1);
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
  });
});
