// RESPONSIBILITY: Unit tests for member attendance listing, stats, lookup, marking, check-out, scoping, and 404/403/409/23505 invariants (Rule 32).
// FLOW: Jest -> mocked ReadRepo/WriteRepo/UoW/Idempotency -> real QueryService & OrchestratorService.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  MemberAttendanceAlreadyCheckedOutException,
  MemberAttendanceAlreadyRecordedException,
  MemberAttendanceForbiddenRecordException,
  MemberAttendanceInvalidTimeRangeException,
  MemberAttendanceMemberNotAssignedException,
  MemberAttendanceMemberNotFoundException,
  MemberAttendanceRecordNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-exceptions/trainer-operations-member-attendance.exceptions';
import { MemberAttendanceReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-repositories/trainer-operations-member-attendance-read.repository';
import { MemberAttendanceWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-repositories/trainer-operations-member-attendance-write.repository';
import { MemberAttendanceOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-services/trainer-operations-member-attendance-orchestrator.service';
import { MemberAttendanceQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-services/trainer-operations-member-attendance-query.service';

import type {
  RawMemberAttendanceRecordRow,
  RawMemberAttendanceStaffRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '11111111-1111-4111-8111-111111111112';
const STAFF_ID = '22222222-2222-4222-8222-222222222201';
const MEMBER_ID = '44444444-4444-4444-8444-444444444401';
const RECORD_ID = '55555555-5555-4555-8555-555555555501';
const ACTOR: AuthenticatedActor = { userId: '99999999-9999-4999-8999-999999999901', role: UserRole.TRAINER, deviceSessionId: 'dev-1', permVersion: 1 };
const STAFF: RawMemberAttendanceStaffRow = { id: STAFF_ID, primary_branch_id: BRANCH_ID, branch_timezone: 'Asia/Kolkata' };
const SAMPLE_ROW: RawMemberAttendanceRecordRow = {
  id: RECORD_ID,
  subject_id: MEMBER_ID,
  attendance_date: '2026-12-28',
  status: 'PRESENT',
  check_in_at: '2026-12-28T06:30:00.000Z',
  check_out_at: '2026-12-28T08:00:00.000Z',
  session_type: 'PT',
  check_in_method: 'MANUAL',
  admin_notes: 'Great session',
  member_name: 'Rahul Sharma',
  member_phone: '9876543210',
};

function makeDeps(): {
  readRepo: jest.Mocked<MemberAttendanceReadRepository>;
  writeRepo: jest.Mocked<MemberAttendanceWriteRepository>;
  queryService: MemberAttendanceQueryService;
  orchestrator: MemberAttendanceOrchestratorService;
} {
  const tenantContext = { getGymId: () => GYM_ID, getTenantScope: () => ({ gymId: GYM_ID, branchId: BRANCH_ID }), getRequestId: () => 'req-1' };
  const manager = {};
  const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager }) };
  const unitOfWork = { execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown }) => Promise<unknown>) => work({ manager })) };
  const idempotency = { executeOnce: jest.fn(async (_in: unknown, handler: () => Promise<{ statusCode: number; body: unknown }>) => ({ ...(await handler()), replayed: false })) };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn().mockResolvedValue(STAFF),
    findMemberAttendancePage: jest.fn().mockResolvedValue({ rows: [SAMPLE_ROW], total: 1 }),
    findStats: jest.fn().mockResolvedValue({ total_check_ins: '3', member_check_ins: '2', staff_check_ins: '1' }),
    findAssignedMembersBasic: jest.fn().mockResolvedValue([{ id: MEMBER_ID, branch_id: BRANCH_ID, full_name: 'Rahul Sharma', phone: '9123456789', is_assigned: true }]),
    findMemberForMarking: jest.fn(),
    findMemberRecordForCheckout: jest.fn(),
  } as unknown as jest.Mocked<MemberAttendanceReadRepository>;
  const writeRepo = {
    insertMemberAttendance: jest.fn().mockResolvedValue(SAMPLE_ROW),
    checkOutMemberRecord: jest.fn().mockResolvedValue({ id: RECORD_ID, check_out_at: new Date('2026-12-28T08:30:00.000Z') }),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<MemberAttendanceWriteRepository>;
  return {
    readRepo,
    writeRepo,
    queryService: new MemberAttendanceQueryService(tenantContext as never, readRepo),
    orchestrator: new MemberAttendanceOrchestratorService(tenantDbManager as never, tenantContext as never, unitOfWork as never, idempotency as never, readRepo, writeRepo),
  };
}

describe('MemberAttendance Services', () => {
  it('maps sessionType, duration, masked phone, and PaginationMeta on listMemberAttendance', async () => {
    const { queryService } = makeDeps();
    const res = await queryService.listMemberAttendance(ACTOR, { page: 1, limit: 10, format: 'json', sessionType: 'PT' });
    expect(res.data.attendance[0]?.sessionType).toBe('PT');
    expect(res.data.attendance[0]?.durationMinutes).toBe(90);
    expect(res.data.attendance[0]?.member?.phone).toBe('******3210');
    expect(res.meta.totalPages).toBe(1);
  });

  it('returns stats and masked members-basic lookup', async () => {
    const { queryService } = makeDeps();
    expect(await queryService.getStats(ACTOR, 'TODAY')).toEqual({ totalCheckIns: 3, memberCheckIns: 2, staffCheckIns: 1 });
    const basics = await queryService.listMembersBasic(ACTOR);
    expect(Array.isArray(basics)).toBe(true);
    expect(basics[0]?.phone).toBe('******6789');
  });

  it('marks member attendance atomically with outbox event and maps 23505 to 409', async () => {
    const { orchestrator, readRepo, writeRepo } = makeDeps();
    readRepo.findMemberForMarking.mockResolvedValueOnce({ id: MEMBER_ID, branch_id: BRANCH_ID, full_name: 'Rahul Sharma', phone: '9876543210', is_assigned: true });
    const res = await orchestrator.markMemberAttendance(ACTOR, { memberId: MEMBER_ID, date: '2026-12-28', checkIn: '06:30', checkOut: '08:00', sessionType: 'PT' }, 'idem-1');
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.sessionType).toBe('PT');
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);

    readRepo.findMemberForMarking.mockResolvedValueOnce({ id: MEMBER_ID, branch_id: BRANCH_ID, full_name: 'Rahul Sharma', phone: '9876543210', is_assigned: true });
    writeRepo.insertMemberAttendance.mockRejectedValueOnce({ code: '23505' });
    await expect(orchestrator.markMemberAttendance(ACTOR, { memberId: MEMBER_ID, date: '2026-12-28', checkIn: '06:30' }, 'idem-2')).rejects.toThrow(MemberAttendanceAlreadyRecordedException);
  });

  it('enforces time range (400), member existence (404), and PT assignment (403)', async () => {
    const { orchestrator, readRepo } = makeDeps();
    await expect(orchestrator.markMemberAttendance(ACTOR, { memberId: MEMBER_ID, date: '2026-12-28', checkIn: '09:00', checkOut: '08:00' }, 'idem-3')).rejects.toThrow(MemberAttendanceInvalidTimeRangeException);
    readRepo.findMemberForMarking.mockResolvedValueOnce(null);
    await expect(orchestrator.markMemberAttendance(ACTOR, { memberId: MEMBER_ID, date: '2026-12-28', checkIn: '08:00' }, 'idem-4')).rejects.toThrow(MemberAttendanceMemberNotFoundException);
    readRepo.findMemberForMarking.mockResolvedValueOnce({ id: MEMBER_ID, branch_id: BRANCH_ID, full_name: 'Other', phone: '9000000000', is_assigned: false });
    await expect(orchestrator.markMemberAttendance(ACTOR, { memberId: MEMBER_ID, date: '2026-12-28', checkIn: '08:00' }, 'idem-5')).rejects.toThrow(MemberAttendanceMemberNotAssignedException);
  });

  it('enforces 404/403/409 disambiguation and atomic outbox on checkOutMember', async () => {
    const { orchestrator, readRepo, writeRepo } = makeDeps();
    readRepo.findMemberRecordForCheckout.mockResolvedValueOnce(null);
    await expect(orchestrator.checkOutMember(ACTOR, RECORD_ID, {}, 'idem-6')).rejects.toThrow(MemberAttendanceRecordNotFoundException);
    readRepo.findMemberRecordForCheckout.mockResolvedValueOnce({ id: RECORD_ID, branch_id: BRANCH_ID, subject_id: MEMBER_ID, attendance_date: '2026-12-28', check_in_at: '2026-12-28T06:30:00.000Z', check_out_at: null, is_assigned: false });
    await expect(orchestrator.checkOutMember(ACTOR, RECORD_ID, {}, 'idem-7')).rejects.toThrow(MemberAttendanceForbiddenRecordException);
    readRepo.findMemberRecordForCheckout.mockResolvedValueOnce({ id: RECORD_ID, branch_id: BRANCH_ID, subject_id: MEMBER_ID, attendance_date: '2026-12-28', check_in_at: '2026-12-28T06:30:00.000Z', check_out_at: '2026-12-28T08:00:00.000Z', is_assigned: true });
    await expect(orchestrator.checkOutMember(ACTOR, RECORD_ID, {}, 'idem-8')).rejects.toThrow(MemberAttendanceAlreadyCheckedOutException);
    readRepo.findMemberRecordForCheckout.mockResolvedValueOnce({ id: RECORD_ID, branch_id: BRANCH_ID, subject_id: MEMBER_ID, attendance_date: '2026-12-28', check_in_at: '2026-12-28T06:30:00.000Z', check_out_at: null, is_assigned: true });
    const ok = await orchestrator.checkOutMember(ACTOR, RECORD_ID, { checkOutTime: '2026-12-28T08:30:00.000Z' }, 'idem-9');
    expect(ok.statusCode).toBe(HttpStatus.OK);
    expect(ok.body.data).toBeNull();
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
  });
});
