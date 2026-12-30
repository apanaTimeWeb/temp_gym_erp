// RESPONSIBILITY: Unit tests for trainer attendance queries, self check-in, manual create, check-out, scoping, and 404/409/403 invariants (Rule 32).
// FLOW: Jest -> mocked ReadRepo/WriteRepo/UoW/Idempotency -> real QueryService & OrchestratorService.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  TrainerAttendanceAlreadyCheckedInException,
  TrainerAttendanceAlreadyCheckedOutException,
  TrainerAttendanceForbiddenScopeException,
  TrainerAttendanceInvalidTimeRangeException,
  TrainerAttendanceMemberNotAssignedException,
  TrainerAttendanceMemberNotFoundException,
  TrainerAttendanceOpenRecordMissingException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-exceptions/trainer-operations-trainer-attendance.exceptions';
import { TrainerAttendanceReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-repositories/trainer-operations-trainer-attendance-read.repository';
import { TrainerAttendanceWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-repositories/trainer-operations-trainer-attendance-write.repository';
import { TrainerAttendanceOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-services/trainer-operations-trainer-attendance-orchestrator.service';
import { TrainerAttendanceQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-services/trainer-operations-trainer-attendance-query.service';

import type {
  RawAttendanceRecordRow,
  RawAttendanceStaffRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '11111111-1111-4111-8111-111111111112';
const STAFF_ID = '22222222-2222-4222-8222-222222222201';
const OTHER_STAFF_ID = '22222222-2222-4222-8222-222222222299';
const MEMBER_ID = '44444444-4444-4444-8444-444444444401';
const ACTOR: AuthenticatedActor = { userId: '99999999-9999-4999-8999-999999999901', role: UserRole.TRAINER, deviceSessionId: 'dev-1', permVersion: 1 };
const STAFF: RawAttendanceStaffRow = { id: STAFF_ID, primary_branch_id: BRANCH_ID, full_name: 'Aarav Trainer', phone: '9876543210', role_code: 'TRAINER', branch_timezone: 'Asia/Kolkata' };
const SAMPLE_ROW: RawAttendanceRecordRow = {
  id: '33333333-3333-4333-8333-333333333301',
  subject_type: 'STAFF',
  subject_id: STAFF_ID,
  attendance_date: '2026-12-28',
  status: 'PRESENT',
  check_in_at: '2026-12-28T06:00:00.000Z',
  check_out_at: '2026-12-28T14:00:00.000Z',
  check_in_method: 'MANUAL',
  admin_notes: null,
  member_name: null,
  member_phone: null,
  staff_name: 'Aarav Trainer',
  staff_phone: '9876543210',
};

function makeDeps(): {
  readRepo: jest.Mocked<TrainerAttendanceReadRepository>;
  writeRepo: jest.Mocked<TrainerAttendanceWriteRepository>;
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  queryService: TrainerAttendanceQueryService;
  orchestrator: TrainerAttendanceOrchestratorService;
} {
  const tenantContext = { getGymId: () => GYM_ID, getTenantScope: () => ({ gymId: GYM_ID, branchId: BRANCH_ID }), getRequestId: () => 'req-1' };
  const manager = {};
  const dataSource = { manager };
  const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue(dataSource) };
  const unitOfWork = { execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown }) => Promise<unknown>) => work({ manager })) };
  const idempotency = { executeOnce: jest.fn(async (_in: unknown, handler: () => Promise<{ statusCode: number; body: unknown }>) => ({ ...(await handler()), replayed: false })) };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn().mockResolvedValue(STAFF),
    findAttendancePage: jest.fn().mockResolvedValue({ rows: [SAMPLE_ROW], total: 1 }),
    findStats: jest.fn().mockResolvedValue({ total_check_ins: '3', member_check_ins: '2', staff_check_ins: '1' }),
    findAssignedMembersBasic: jest.fn().mockResolvedValue([{ id: MEMBER_ID, branch_id: BRANCH_ID, full_name: 'Rahul Sharma', phone: '9123456789', is_assigned: true }]),
    findMemberForAttendance: jest.fn(),
    findLatestStaffAttendance: jest.fn().mockResolvedValue(null),
    findOpenStaffAttendance: jest.fn(),
  } as unknown as jest.Mocked<TrainerAttendanceReadRepository>;
  const writeRepo = {
    insertAttendanceRecord: jest.fn().mockResolvedValue(SAMPLE_ROW),
    checkOutOpenStaffRecord: jest.fn().mockResolvedValue({ id: SAMPLE_ROW.id, check_out_at: new Date('2026-12-28T14:00:00.000Z') }),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<TrainerAttendanceWriteRepository>;
  return {
    readRepo,
    writeRepo,
    unitOfWork,
    idempotency,
    queryService: new TrainerAttendanceQueryService(tenantContext as never, readRepo),
    orchestrator: new TrainerAttendanceOrchestratorService(tenantDbManager as never, tenantContext as never, unitOfWork as never, idempotency as never, readRepo, writeRepo),
  };
}

describe('TrainerAttendance Services', () => {
  it('masks phone PII and builds PaginationMeta on listAttendance', async () => {
    const { queryService } = makeDeps();
    const res = await queryService.listAttendance(ACTOR, { page: 1, limit: 10, format: 'json' });
    expect(res.data.attendance[0]?.staff?.phone).toBe('******3210');
    expect(res.data.attendance[0]?.durationMinutes).toBe(480);
    expect(res.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false });
  });

  it('rejects listAttendance when querying another trainer staffId (403)', async () => {
    const { queryService } = makeDeps();
    await expect(queryService.listAttendance(ACTOR, { page: 1, limit: 10, format: 'json', staffId: OTHER_STAFF_ID })).rejects.toThrow(TrainerAttendanceForbiddenScopeException);
  });

  it('maps stats counters and masks members-basic lookup', async () => {
    const { queryService } = makeDeps();
    const stats = await queryService.getStats(ACTOR, 'TODAY');
    expect(stats).toEqual({ totalCheckIns: 3, memberCheckIns: 2, staffCheckIns: 1 });
    const members = await queryService.listMembersBasic(ACTOR);
    expect(Array.isArray(members)).toBe(true);
    expect(members[0]?.phone).toBe('******6789');
  });

  it('records self check-in atomically with outbox event and rejects duplicate/impersonated check-in', async () => {
    const { orchestrator, readRepo, writeRepo } = makeDeps();
    const ok = await orchestrator.createAttendance(ACTOR, { isSelfCheckIn: true, staffId: STAFF_ID }, 'idem-1');
    expect(ok.statusCode).toBe(HttpStatus.CREATED);
    expect(ok.body.data).toBeNull();
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);

    await expect(orchestrator.createAttendance(ACTOR, { isSelfCheckIn: true, staffId: OTHER_STAFF_ID }, 'idem-2')).rejects.toThrow(TrainerAttendanceForbiddenScopeException);
    readRepo.findLatestStaffAttendance.mockResolvedValueOnce({ id: SAMPLE_ROW.id, branch_id: BRANCH_ID, attendance_date: '2026-12-28', check_in_at: '2026-12-28T06:00:00.000Z', check_out_at: null });
    await expect(orchestrator.createAttendance(ACTOR, { isSelfCheckIn: true, staffId: STAFF_ID }, 'idem-3')).rejects.toThrow(TrainerAttendanceAlreadyCheckedInException);
  });

  it('enforces member existence (404), assignment (403), and time range (400) on manual create', async () => {
    const { orchestrator, readRepo } = makeDeps();
    await expect(orchestrator.createAttendance(ACTOR, { type: 'MEMBER', memberId: MEMBER_ID, date: '2026-12-28', checkIn: '10:00', checkOut: '09:00' }, 'idem-4')).rejects.toThrow(TrainerAttendanceInvalidTimeRangeException);
    readRepo.findMemberForAttendance.mockResolvedValueOnce(null);
    await expect(orchestrator.createAttendance(ACTOR, { type: 'MEMBER', memberId: MEMBER_ID, date: '2026-12-28', checkIn: '09:00' }, 'idem-5')).rejects.toThrow(TrainerAttendanceMemberNotFoundException);
    readRepo.findMemberForAttendance.mockResolvedValueOnce({ id: MEMBER_ID, branch_id: BRANCH_ID, full_name: 'Unassigned', phone: '9000000000', is_assigned: false });
    await expect(orchestrator.createAttendance(ACTOR, { type: 'MEMBER', memberId: MEMBER_ID, date: '2026-12-28', checkIn: '09:00' }, 'idem-6')).rejects.toThrow(TrainerAttendanceMemberNotAssignedException);
  });

  it('distinguishes 404 absent vs 409 already checked out on checkOutSelf and rejects peer staffId', async () => {
    const { orchestrator, readRepo, writeRepo } = makeDeps();
    await expect(orchestrator.checkOutSelf(ACTOR, OTHER_STAFF_ID, {}, 'idem-7')).rejects.toThrow(TrainerAttendanceForbiddenScopeException);
    readRepo.findOpenStaffAttendance.mockResolvedValueOnce(null);
    readRepo.findLatestStaffAttendance.mockResolvedValueOnce(null);
    await expect(orchestrator.checkOutSelf(ACTOR, STAFF_ID, {}, 'idem-8')).rejects.toThrow(TrainerAttendanceOpenRecordMissingException);
    readRepo.findOpenStaffAttendance.mockResolvedValueOnce(null);
    readRepo.findLatestStaffAttendance.mockResolvedValueOnce({ id: SAMPLE_ROW.id, branch_id: BRANCH_ID, attendance_date: '2026-12-28', check_in_at: '2026-12-28T06:00:00.000Z', check_out_at: '2026-12-28T14:00:00.000Z' });
    await expect(orchestrator.checkOutSelf(ACTOR, STAFF_ID, {}, 'idem-9')).rejects.toThrow(TrainerAttendanceAlreadyCheckedOutException);
    readRepo.findOpenStaffAttendance.mockResolvedValueOnce({ id: SAMPLE_ROW.id, branch_id: BRANCH_ID, attendance_date: '2026-12-28', check_in_at: '2026-12-28T06:00:00.000Z', check_out_at: null });
    const res = await orchestrator.checkOutSelf(ACTOR, STAFF_ID, { checkOutTime: '2026-12-28T15:00:00.000Z' }, 'idem-10');
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
  });

  it('maps PG unique constraint 23505 on insert to 409 Conflict', async () => {
    const { orchestrator, writeRepo } = makeDeps();
    writeRepo.insertAttendanceRecord.mockRejectedValueOnce({ code: '23505' });
    await expect(orchestrator.createAttendance(ACTOR, { isSelfCheckIn: true, staffId: STAFF_ID }, 'idem-11')).rejects.toThrow(TrainerAttendanceAlreadyCheckedInException);
  });
});
