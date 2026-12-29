// RESPONSIBILITY: Unit tests for attendance-dashboard domain TZ/time parsing, phone masking, staff CRUD, duplicate 409, cache SHA-256 hash, RAG, and idempotency replay.
// FLOW: Jest -> createAttendanceHarness() -> verifies controllers/services/domain helpers.

import { createHash } from 'node:crypto';

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  AttendanceDateRangeFilter,
  StaffAttendanceRole,
  StaffAttendanceShift,
  StaffAttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import {
  formatPunchDuration,
  maskMemberPhone,
  parseAttendanceTimestamp,
  resolveAttendanceDateWindow,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-domain/admin-attendance-dashboard.domain';
import {
  AttendanceBranchNotFoundException,
  AttendanceDuplicateRecordException,
  AttendanceInvalidDateRangeException,
  AttendanceInvalidTimeOrderException,
  AttendanceQueryFailedException,
  AttendanceUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-exceptions/admin-attendance-dashboard.exceptions';
import {
  mapAttendanceBranchesToRag,
  mapAttendanceSummaryToRag,
  mapAttendanceTrendToRag,
  mapMemberAttendanceToRag,
  mapStaffAttendanceToRag,
  mapStaffOptionsToRag,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-mappers/admin-attendance-dashboard-rag.mapper';
import { AttendanceStatus } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/attendance-record.entity';
import {
  ATTENDANCE_MOCK_SCENARIOS,
  MOCK_MEMBER_ATTENDANCE,
  MOCK_STAFF_ATTENDANCE,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-tests/fixtures/admin-attendance-dashboard-mock-scenarios';
import { createAttendanceHarness } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-tests/harness/attendance-dashboard.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const REQ_ID = '99999999-9999-4999-8999-999999999999';
const BRANCH_ID = '11111111-1111-4111-8111-111111111111';
const STAFF_ID = '66666666-6666-4666-8666-666666666661';
const REC_ID = '96000000-0000-4000-8000-000000000002';
const IDEM_KEY = '77777777-7777-4777-8777-777777777777';
const ACTOR: AuthenticatedActor = { userId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', role: UserRole.ADMIN, deviceSessionId: 'sess-1', permVersion: 1 };

function makeRes(): { status: jest.Mock; setHeader: jest.Mock } { return { status: jest.fn(), setHeader: jest.fn() }; }
function makeCache(): { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock; delMany: jest.Mock } {
  return {
    buildKey: jest.fn((ns: string, t: string, id: string) => `cache:${ns}:${t}:${id}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };
}
function makeUow(): { execute: jest.Mock; runAfterCommit: () => Promise<void> } {
  const hooks: Array<() => Promise<void> | void> = [];
  const execute = jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit(fn: () => Promise<void> | void): void }) => Promise<unknown>) =>
    work({ manager: {}, onAfterCommit: (fn) => { hooks.push(fn); } }));
  return { execute, runAfterCommit: async (): Promise<void> => { for (const h of hooks) await h(); } };
}

describe('AdminAttendanceDashboard Service & Domain', () => {
  it('validates domain helpers: Feb-30, IST clock parsing, duration, phone masking, and 8 scenarios', () => {
    expect(() => resolveAttendanceDateWindow(new Date('2026-12-23T12:00:00Z'), 'Asia/Kolkata', AttendanceDateRangeFilter.CUSTOM, '2026-02-30', '2026-03-01')).toThrow(AttendanceInvalidDateRangeException);
    const inIst = parseAttendanceTimestamp('06:00 AM', '2026-12-23', 'Asia/Kolkata');
    expect(inIst.toISOString()).toBe('2026-12-23T00:30:00.000Z');
    const outIst = parseAttendanceTimestamp('03:15 PM', '2026-12-23', 'Asia/Kolkata');
    expect(formatPunchDuration(inIst, outIst, false)).toBe('9h 15m');
    expect(formatPunchDuration(inIst, null, true)).toBe('—');
    expect(maskMemberPhone('9876543210')).toBe('••••••3210');
    expect(Object.keys(ATTENDANCE_MOCK_SCENARIOS)).toHaveLength(8);
  });

  it('masks member phones, hashes staff search cache keys, and builds all 6 RAG projections', async () => {
    const cache = makeCache();
    const h = await createAttendanceHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      redisCache: cache,
      memberRepo: {
        getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
        findMemberRecords: jest.fn().mockResolvedValue({
          rows: [{
            id: REC_ID, member_id: STAFF_ID, member_name: 'Rahul Sharma', member_phone: '9876543210',
            branch_id: BRANCH_ID, branch_name: 'Andheri East', check_in_at: new Date('2026-12-23T01:00:00Z'),
            check_out_at: null, attendance_date: '2026-12-23', status: AttendanceStatus.PRESENT,
            plan_name: 'Gold Pro', trainer_id: null, trainer_name: null, session_type: null, check_in_method: null,
          }],
          total: 1,
        }),
        getSummary: jest.fn().mockResolvedValue({ todayTotal: 5, todayPresent: 4, todayLate: 1, weeklyAverage: 3.5, peakHour: '18:00', trendVsLastWeek: 12.5, uniqueMembersThisMonth: 4 }),
        getTrend: jest.fn().mockResolvedValue([{ date: '2026-12-23', count: 5 }]),
        findBranchRefs: jest.fn().mockResolvedValue([{ id: BRANCH_ID, name: 'Andheri East' }]),
      },
      staffRepo: {
        findStaffRecords: jest.fn().mockResolvedValue({ rows: [], total: 0, counts: { total: 0, present: 0, late: 0, onLeave: 0 } }),
        findStaffOptions: jest.fn().mockResolvedValue([{ id: STAFF_ID, name: 'Rohit Mehta', role: StaffAttendanceRole.MANAGER, branchName: 'Andheri East', shift: StaffAttendanceShift.MORNING }]),
      },
    });

    const mem = await h.queryController.fetchRecords(ACTOR, {});
    expect(mem.data[0]?.memberPhone).toBe('••••••3210');
    expect(mem.data[0]?.memberPhone).not.toContain('987654');
    const summary = await h.queryController.fetchSummary(ACTOR, {});
    expect(summary.peakHour).toBe('18:00');
    const trend = await h.queryController.fetchTrend(ACTOR, {});
    expect(trend).toHaveLength(1);
    const branches = await h.queryController.fetchBranchReferences(ACTOR, {});
    expect(branches.items).toHaveLength(1);
    await h.queryController.fetchStaffRecords(ACTOR, { search: 'Rohit' });
    const setKey = String(cache.set.mock.calls[0]?.[0] ?? '');
    expect(setKey).toContain(createHash('sha256').update('Rohit').digest('hex').slice(0, 16));
    expect(setKey).not.toContain('Rohit');
    const opts = await h.queryController.fetchStaffOptions(ACTOR, {});
    expect(opts).toHaveLength(1);

    expect(mapMemberAttendanceToRag([MOCK_MEMBER_ATTENDANCE])).toContain('••••••3210');
    expect(mapAttendanceSummaryToRag(summary)).toContain('18:00');
    expect(mapAttendanceTrendToRag(trend)).toContain('2026-12-23: 5');
    expect(mapAttendanceBranchesToRag(branches)).toContain('Andheri East');
    expect(mapStaffAttendanceToRag({ items: [MOCK_STAFF_ATTENDANCE], counts: { total: 1, present: 1, late: 0, onLeave: 0 } })).toContain('Rohit Mehta');
    expect(mapStaffOptionsToRag(opts)).toContain('Rohit Mehta');

    await expect(h.queryController.fetchRecords(undefined, {})).rejects.toThrow(AttendanceUnauthenticatedException);
    await h.moduleRef.close();
  });

  it('guards DB failures, missing branch (404), bad check-out order (400), dup punch (409), and bumps cache after commit', async () => {
    const cache = makeCache();
    const uow = makeUow();
    const insertRecord = jest.fn().mockResolvedValue(REC_ID);
    const findBranchIdByName = jest.fn().mockResolvedValue(null);
    const h = await createAttendanceHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      unitOfWork: { execute: uow.execute },
      idempotency: { executeOnce: (async <T extends Record<string, unknown>>(_i: unknown, fn: () => Promise<{ statusCode: number; body: T }>) => ({ replayed: false, ...(await fn()) })) as IdempotencyService['executeOnce'] },
      redisCache: cache,
      memberRepo: { getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata') },
      staffRepo: {
        findBranchIdByName,
        findStaffOwnerId: jest.fn().mockResolvedValue(STAFF_ID),
        findStaffRecordById: jest.fn().mockResolvedValue({
          id: REC_ID, staff_id: STAFF_ID, staff_name: 'Rohit Mehta', staff_role_label: 'MANAGER', role_code: 'MANAGER',
          branch_name: 'Andheri East', shift_label: 'MORNING', check_in_at: new Date('2026-12-23T00:30:00Z'),
          check_out_at: new Date('2026-12-23T09:30:00Z'), attendance_date: '2026-12-23', status: AttendanceStatus.PRESENT, admin_notes: null,
        }),
      },
      writeRepo: { insertRecord, lockActiveStaffById: jest.fn(), updateRecord: jest.fn(), recordEventAndAudit: jest.fn().mockResolvedValue(undefined) },
    });

    const baseDto = { name: 'Rohit Mehta', role: StaffAttendanceRole.MANAGER, branchName: 'Andheri East', shift: StaffAttendanceShift.MORNING, date: '2026-12-23', status: StaffAttendanceStatus.PRESENT, checkInTime: '06:00 AM', checkOutTime: '03:00 PM' };
    await expect(h.commandController.createStaffRecord(ACTOR, baseDto, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(AttendanceBranchNotFoundException);

    findBranchIdByName.mockResolvedValue(BRANCH_ID);
    await expect(h.commandController.createStaffRecord(ACTOR, { ...baseDto, checkInTime: '03:00 PM', checkOutTime: '06:00 AM' }, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(AttendanceInvalidTimeOrderException);

    insertRecord.mockRejectedValueOnce({ code: '23505' });
    await expect(h.commandController.createStaffRecord(ACTOR, baseDto, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(AttendanceDuplicateRecordException);

    const created = await h.commandController.createStaffRecord(ACTOR, baseDto, IDEM_KEY, undefined, makeRes() as unknown as Response);
    expect(created.data.duration).toBe('9h 0m');
    expect(cache.set).not.toHaveBeenCalled();
    await uow.runAfterCommit();
    expect(cache.set).toHaveBeenCalledTimes(1);
    await h.moduleRef.close();

    const failH = await createAttendanceHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      memberRepo: { getTenantTimezone: jest.fn().mockRejectedValue(new Error('raw pg leak')) },
    });
    await expect(failH.queryController.fetchSummary(ACTOR, {})).rejects.toThrow(AttendanceQueryFailedException);
    await failH.moduleRef.close();
  });

  it('sets X-Cache: IDEMPOTENCY_HIT header on replayed mutation', async () => {
    const res = makeRes();
    const h = await createAttendanceHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      idempotency: { executeOnce: jest.fn().mockResolvedValue({ replayed: true, statusCode: HttpStatus.CREATED, body: { success: true, message: 'ok', data: MOCK_STAFF_ATTENDANCE, requestId: REQ_ID } }) },
    });
    await h.commandController.createStaffRecord(
      ACTOR,
      { name: 'Rohit Mehta', role: StaffAttendanceRole.MANAGER, branchName: 'Andheri East', shift: StaffAttendanceShift.MORNING, date: '2026-12-23', status: StaffAttendanceStatus.ON_LEAVE, checkInTime: '—' },
      IDEM_KEY, undefined, res as unknown as Response,
    );
    expect(res.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    await h.moduleRef.close();
  });
});
