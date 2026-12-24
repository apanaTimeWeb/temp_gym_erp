// RESPONSIBILITY: Unit specs verifying date/UUID guards, rate math, heatmap/peakDay, caching, ?format=rag, and safe error handling.
// FLOW: Jest -> domain helpers & createAttendanceReportsHarness() -> zero network/DB.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  computeAttendanceRate,
  computeAvgDaily,
  parseOptionalReportBranchId,
  validateReportDateRange,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-domain/admin-attendance-reports.domain';
import {
  AttendanceReportsBranchNotFoundException,
  AttendanceReportsInvalidDatesException,
  AttendanceReportsInvalidIdException,
  AttendanceReportsQueryFailedException,
  AttendanceReportsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-exceptions/admin-attendance-reports.exceptions';
import { createAttendanceReportsHarness } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-tests/harness/attendance-reports.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BR_A = '11111111-1111-4111-8111-111111111111';
const REQ_ID = '88888888-8888-4888-8888-888888888881';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '66666666-6666-4666-8666-666666666666',
  permVersion: 1,
};

function mockResponse(): { res: Response; setHeader: jest.Mock } {
  const setHeader = jest.fn();
  return { res: { setHeader } as unknown as Response, setHeader };
}

describe('admin-attendance/attendance-reports Service & Domain', () => {
  it('validates real ISO calendar dates, <=366d span, branch UUIDs, and zero-safe rate math', () => {
    expect(validateReportDateRange('2026-10-01', '2026-10-07')).toBe(7);
    expect(() => validateReportDateRange('2026-02-30', '2026-03-01')).toThrow(AttendanceReportsInvalidDatesException);
    expect(() => validateReportDateRange('2026-10-10', '2026-10-01')).toThrow(AttendanceReportsInvalidDatesException);
    expect(() => validateReportDateRange('2025-01-01', '2026-01-02')).toThrow(AttendanceReportsInvalidDatesException);
    expect(parseOptionalReportBranchId('all')).toBeNull();
    expect(parseOptionalReportBranchId(BR_A)).toBe(BR_A);
    expect(() => parseOptionalReportBranchId('g1')).toThrow(AttendanceReportsInvalidIdException);
    expect(computeAttendanceRate(0, 0)).toBe(0);
    expect(computeAttendanceRate(3, 4)).toBe(75);
    expect(computeAvgDaily(15, 7)).toBe(2.1);
  });

  it('builds summary + 7-day heatmap, caches results, and renders ?format=rag Markdown', async () => {
    const harness = createAttendanceReportsHarness(GYM_A, REQ_ID);
    harness.readRepo.listActiveBranches.mockResolvedValueOnce([{ id: BR_A, name: 'Downtown Main' }]);
    harness.readRepo.fetchBranchTotals.mockResolvedValueOnce([
      { branch_id: BR_A, total_check_ins: 3, total_records: 4 },
    ]);
    harness.readRepo.fetchBranchWeekdayCounts.mockResolvedValueOnce([
      { branch_id: BR_A, iso_dow: 1, check_ins: 2, total_records: 2 },
      { branch_id: BR_A, iso_dow: 3, check_ins: 1, total_records: 2 },
    ]);

    const r1 = mockResponse();
    const res = await harness.controller.fetchAttendanceReport(
      ACTOR,
      { from: '2026-10-05', to: '2026-10-11' },
      r1.res,
    );
    expect(typeof res).toBe('object');
    if (typeof res !== 'string') {
      expect(res.data.attendanceSummary[0]).toMatchObject({
        gymId: BR_A,
        gymName: 'Downtown Main',
        totalCheckIns: 3,
        attendanceRate: 75,
        peakDay: 'Monday',
      });
      expect(res.data.attendanceHeatmap).toHaveLength(7);
      expect(res.data.attendanceHeatmap[0]).toMatchObject({ day: 'Mon', count: 2, rate: 100 });
      expect(res.data.attendanceHeatmap[2]).toMatchObject({ day: 'Wed', count: 1, rate: 50 });
    }

    const r2 = mockResponse();
    const rag = await harness.controller.fetchAttendanceReport(
      ACTOR,
      { from: '2026-10-05', to: '2026-10-11', format: 'rag' },
      r2.res,
    );
    expect(r2.setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(String(rag)).toContain('Downtown Main');
    expect(harness.readRepo.fetchBranchTotals).toHaveBeenCalledTimes(1);

    harness.readRepo.listActiveBranches.mockResolvedValueOnce([{ id: BR_A, name: 'Downtown Main' }]);
    const refRes = mockResponse();
    const refs = await harness.controller.fetchBranchReferences(ACTOR, { format: 'rag' }, refRes.res);
    expect(String(refs)).toContain('Downtown Main');
  });

  it('returns N/A peakDay on empty records and enforces 401, 404 foreign branch, and safe 500', async () => {
    const harness = createAttendanceReportsHarness(GYM_A, REQ_ID);
    const { res } = mockResponse();

    await expect(
      harness.controller.fetchAttendanceReport(undefined, { from: '2026-10-01', to: '2026-10-07' }, res),
    ).rejects.toThrow(AttendanceReportsUnauthenticatedException);
    await expect(harness.controller.fetchBranchReferences(undefined, {}, res)).rejects.toThrow(
      AttendanceReportsUnauthenticatedException,
    );

    harness.readRepo.listActiveBranches.mockResolvedValueOnce([]);
    await expect(
      harness.service.getAttendanceReport({ from: '2026-10-01', to: '2026-10-07', branchId: BR_A }),
    ).rejects.toThrow(AttendanceReportsBranchNotFoundException);

    harness.readRepo.listActiveBranches.mockResolvedValueOnce([{ id: BR_A, name: 'Empty Branch' }]);
    const empty = await harness.service.getAttendanceReport({ from: '2026-11-01', to: '2026-11-07' });
    if (typeof empty !== 'string') {
      expect(empty.data.attendanceSummary[0]?.peakDay).toBe('N/A');
      expect(empty.data.attendanceSummary[0]?.attendanceRate).toBe(0);
    }

    harness.readRepo.listActiveBranches.mockRejectedValueOnce(new Error('secret db failure'));
    await expect(
      harness.service.getAttendanceReport({ from: '2026-12-01', to: '2026-12-07' }),
    ).rejects.toThrow(AttendanceReportsQueryFailedException);
  });
});
