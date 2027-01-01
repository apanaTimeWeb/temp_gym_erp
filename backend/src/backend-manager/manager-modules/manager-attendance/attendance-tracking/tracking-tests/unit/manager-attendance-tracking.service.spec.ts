// RESPONSIBILITY: Behavioral unit tests for attendance-tracking CRUD, duplicate 409, checkout guards, TZ parsing & error honesty.
import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  AttendanceAlreadyCheckedOutException,
  AttendanceDuplicateException,
  AttendanceInvalidDateException,
  AttendanceInvalidIdException,
  AttendanceInvalidSubjectException,
  AttendanceNotCheckedInException,
  AttendanceNotFoundException,
  AttendanceQueryFailedException,
  AttendanceSubjectNotFoundException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-exceptions/manager-attendance-tracking.exceptions';
import { createAttendanceTrackingHarness } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-tests/harness/attendance-tracking.harness';
import {
  buildSeededAttendanceRow,
  buildSeededLockedRow,
  buildSeededMemberRow,
  buildSeededStaffRow,
  HARNESS_ACTOR_ID,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_MEMBER_ID,
  HARNESS_RECORD_ID,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-tests/harness/attendance-tracking.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = { userId: HARNESS_ACTOR_ID, role: UserRole.MANAGER, deviceSessionId: '88888888-8888-4888-8888-888888888888', permVersion: 1 };
const IDEM_KEY = '99999999-9999-4999-8999-999999999999';

describe('ManagerAttendanceTracking', () => {
  it('lists records, stats, history & masked member/staff lookups and surfaces DB errors as 500', async () => {
    const h = await createAttendanceTrackingHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({ rows: [buildSeededAttendanceRow()], total: 1 });
    const list = await h.queryService.findAllRecords({ page: 1, limit: 10, format: 'json', status: 'LEAVE' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({ gymId: HARNESS_GYM_ID, status: 'ON_LEAVE' }));
    expect(list.data.attendances[0]?.member?.name).toBe('Amit Sharma');

    h.readRepo.getStats.mockResolvedValueOnce({ totalCheckIns: 5, memberCheckIns: 4, staffCheckIns: 1 });
    expect((await h.queryService.getStats({ range: 'today' })).totalCheckIns).toBe(5);

    h.readRepo.findHistory.mockResolvedValueOnce([buildSeededAttendanceRow()]);
    expect(await h.queryService.findHistory({ userId: HARNESS_MEMBER_ID, type: 'MEMBER', month: '2026-12' })).toHaveLength(1);

    h.lookupRepo.findMemberSnapshots.mockResolvedValueOnce([buildSeededMemberRow()]);
    expect((await h.queryService.findMembers({})).members[0]?.phone).toBe('••••••3210');

    h.lookupRepo.findStaffSnapshots.mockResolvedValueOnce([buildSeededStaffRow()]);
    expect((await h.queryService.findStaff({})).staff[0]?.phone).toBe('••••••2233');

    h.readRepo.findPaginated.mockResolvedValueOnce({ rows: [buildSeededAttendanceRow()], total: 1 });
    await h.queryService.findAllRecords({ page: 1, limit: 10, format: 'json', date: '2026-11-15', startDate: '2026-12-01', endDate: '2026-12-31', month: '2026-12' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({
      gymId: HARNESS_GYM_ID, date: '2026-11-15', startDate: undefined, endDate: undefined, month: undefined,
    }));

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG down'));
    await expect(h.queryService.findAllRecords({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(AttendanceQueryFailedException);
  });

  it('rejects missing subject, Feb-30 rollover, missing owner (404) & duplicate daily check-in (409)', async () => {
    const h = await createAttendanceTrackingHarness();
    await expect(h.orchestrator.markAttendance(ACTOR, { type: 'MEMBER', date: '2026-12-26' }, IDEM_KEY)).rejects.toThrow(AttendanceInvalidSubjectException);
    await expect(h.orchestrator.markAttendance(ACTOR, { type: 'MEMBER', memberId: HARNESS_MEMBER_ID, date: '2026-02-30' }, IDEM_KEY)).rejects.toThrow(AttendanceInvalidDateException);

    h.lookupRepo.findActiveMemberOwner.mockResolvedValueOnce(null);
    await expect(h.orchestrator.markAttendance(ACTOR, { type: 'MEMBER', memberId: HARNESS_MEMBER_ID, date: '2026-12-26' }, IDEM_KEY)).rejects.toThrow(AttendanceSubjectNotFoundException);

    h.lookupRepo.findActiveMemberOwner.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, branch_id: HARNESS_BRANCH_ID, full_name: 'Amit Sharma' });
    h.writeRepo.insertRecord.mockRejectedValueOnce({ code: '23505' });
    await expect(h.orchestrator.markAttendance(ACTOR, { type: 'MEMBER', memberId: HARNESS_MEMBER_ID, date: '2026-12-26', checkIn: '09:00', status: 'PRESENT' }, IDEM_KEY)).rejects.toThrow(AttendanceDuplicateException);
    expect(h.redisCache.set).not.toHaveBeenCalled();

    // BUG-0430: staff check-in (PRESENT) requires ACTIVE staff; ON_LEAVE/ABSENT only excludes TERMINATED.
    h.lookupRepo.findActiveStaffOwner.mockResolvedValueOnce(null);
    await expect(h.orchestrator.markAttendance(ACTOR, { type: 'STAFF', staffId: HARNESS_MEMBER_ID, date: '2026-12-26', status: 'PRESENT' }, IDEM_KEY)).rejects.toThrow(AttendanceSubjectNotFoundException);
    expect(h.lookupRepo.findActiveStaffOwner).toHaveBeenCalledWith(expect.anything(), HARNESS_GYM_ID, HARNESS_MEMBER_ID, HARNESS_BRANCH_ID, true);
  });

  it('marks attendance using owner branch_id and enforces checkout state guards', async () => {
    const h = await createAttendanceTrackingHarness();
    h.lookupRepo.findActiveMemberOwner.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, branch_id: HARNESS_BRANCH_ID, full_name: 'Amit Sharma' });
    h.writeRepo.insertRecord.mockResolvedValueOnce(HARNESS_RECORD_ID);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededAttendanceRow());
    const marked = await h.orchestrator.markAttendance(ACTOR, { type: 'MEMBER', memberId: HARNESS_MEMBER_ID, date: '2026-12-26', checkIn: '09:00', status: 'PRESENT', checkInMethod: 'Manual' }, IDEM_KEY);
    expect(marked.statusCode).toBe(HttpStatus.CREATED);
    expect(h.writeRepo.insertRecord).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ branchId: HARNESS_BRANCH_ID, checkInMethod: 'MANUAL' }));

    await expect(h.orchestrator.checkOutAttendance(ACTOR, 'bad-id', IDEM_KEY)).rejects.toThrow(AttendanceInvalidIdException);
    h.writeRepo.lockRecordById.mockResolvedValueOnce(null);
    await expect(h.orchestrator.checkOutAttendance(ACTOR, HARNESS_RECORD_ID, IDEM_KEY)).rejects.toThrow(AttendanceNotFoundException);

    h.writeRepo.lockRecordById.mockResolvedValueOnce(buildSeededLockedRow({ status: 'ON_LEAVE' }));
    await expect(h.orchestrator.checkOutAttendance(ACTOR, HARNESS_RECORD_ID, IDEM_KEY)).rejects.toThrow(AttendanceNotCheckedInException);

    h.writeRepo.lockRecordById.mockResolvedValueOnce(buildSeededLockedRow({ check_out_at: '2026-12-26T05:00:00.000Z' }));
    await expect(h.orchestrator.checkOutAttendance(ACTOR, HARNESS_RECORD_ID, IDEM_KEY)).rejects.toThrow(AttendanceAlreadyCheckedOutException);

    h.writeRepo.lockRecordById.mockResolvedValueOnce(buildSeededLockedRow());
    h.writeRepo.checkOutRecordById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededAttendanceRow({ check_out_at: '2026-12-26T04:30:00.000Z' }));
    const out = await h.orchestrator.checkOutAttendance(ACTOR, HARNESS_RECORD_ID, IDEM_KEY);
    expect(out.body.data.durationMinutes).toBe(60);
    expect(h.redisCache.set).toHaveBeenCalledTimes(2);
  });
});
