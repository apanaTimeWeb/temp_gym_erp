// RESPONSIBILITY: Owns MSW handlers for Admin member & staff attendance endpoints in isolated test/harness mode.
// DATA FLOW: attendance API client → module-owned MSW handler → module-owned fixture → TanStack Query/UI.

import { format } from 'date-fns';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { MOCK_ADMIN_ATTENDANCE_RECORDS_EXPANDED } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/mocks/fixtures/AdminAttendanceDashboardMockFixtures';
import {
  MOCK_STAFF_ATTENDANCE_RECORDS,
  MOCK_STAFF_REFERENCE_OPTIONS,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/mocks/fixtures/AdminAttendanceDashboardStaffMockFixtures';
import type { AdminAttendanceJsonObject } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardMockHandlerTypes';
import type { StaffAttendanceRecord } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';
import { computeDuration } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardFormatters';
import { normalizeAdminAttendanceDashboardMockPagination } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardMockPagination';

let staffAttendanceState: StaffAttendanceRecord[] = structuredClone(MOCK_STAFF_ATTENDANCE_RECORDS);
const idempotencyStore = new Map<string, StaffAttendanceRecord>();

export function resetAdminAttendanceStaffMockState(): void {
  staffAttendanceState = structuredClone(MOCK_STAFF_ATTENDANCE_RECORDS);
  idempotencyStore.clear();
}

async function parseRequestBody(request: Request): Promise<unknown> {
  try {
    return await request.clone().json();
  } catch {
    return undefined;
  }
}

function asRecord(value: unknown): AdminAttendanceJsonObject {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as AdminAttendanceJsonObject) : {};
}

const ok = <T>(data: T, message = 'Success', status = StatusCodes.OK) =>
  HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() }, { status });

const paged = <T>(data: T[], page: number, limit: number, message = 'Success') => {
  const safeLimit = Math.min(100, Number.isSafeInteger(limit) && limit > 0 ? limit : 10);
  const totalPages = Math.max(1, Math.ceil(data.length / safeLimit));
  const safePage = Math.min(totalPages, Number.isSafeInteger(page) && page > 0 ? page : 1);
  const start = (safePage - 1) * safeLimit;
  const pageData = data.slice(start, start + safeLimit);
  return HttpResponse.json({
    success: true,
    message,
    data: pageData,
    meta: {
      total: data.length,
      page: safePage,
      limit: safeLimit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
    requestId: globalThis.crypto.randomUUID(),
  });
};

const DAY_MS = 86_400_000;
const ATTENDANCE_FIXTURE_ANCHOR = new Date('2026-10-06T00:00:00.000Z');

function getCurrentAttendanceRecords() {
  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const anchorKey = format(ATTENDANCE_FIXTURE_ANCHOR, 'yyyy-MM-dd');
  const shiftDays = Math.round(
    (new Date(`${todayKey}T00:00:00.000Z`).getTime() - new Date(`${anchorKey}T00:00:00.000Z`).getTime()) / DAY_MS,
  );
  return MOCK_ADMIN_ATTENDANCE_RECORDS_EXPANDED.map((record) => {
    const originalDate = new Date(`${record.date}T00:00:00.000Z`);
    const shiftedDate = new Date(originalDate.getTime() + shiftDays * DAY_MS);
    const shiftTimestamp = (value: string | null) =>
      value ? new Date(new Date(value).getTime() + shiftDays * DAY_MS).toISOString() : null;
    return {
      ...record,
      date: format(shiftedDate, 'yyyy-MM-dd'),
      checkInTime: shiftTimestamp(record.checkInTime) ?? record.checkInTime,
      checkOutTime: shiftTimestamp(record.checkOutTime),
    };
  });
}

function rangeStartAndEnd(range: string, today = new Date(), customStart?: string | null, customEnd?: string | null) {
  const normalized = range.toUpperCase();
  if (normalized === 'CUSTOM' && customStart && customEnd) {
    return {
      start: new Date(`${customStart}T00:00:00.000Z`),
      end: new Date(`${customEnd}T23:59:59.999Z`),
    };
  }
  const start = new Date(`${format(today, 'yyyy-MM-dd')}T00:00:00.000Z`);
  const end = new Date(`${format(today, 'yyyy-MM-dd')}T23:59:59.999Z`);
  if (normalized === 'YESTERDAY') {
    start.setUTCDate(start.getUTCDate() - 1);
    end.setUTCDate(end.getUTCDate() - 1);
  } else if (normalized === 'THIS_WEEK') {
    start.setUTCDate(start.getUTCDate() - 6);
  } else if (normalized === 'THIS_MONTH') {
    start.setUTCDate(1);
  } else if (normalized === 'LAST_MONTH') {
    start.setUTCMonth(start.getUTCMonth() - 1, 1);
    end.setUTCDate(0);
  } else if (normalized === 'THIS_YEAR') {
    start.setUTCMonth(0, 1);
  }
  return { start, end };
}

export const adminAttendanceMockHandlers = [
  http.get('*/api/v1/admin/attendance/records', ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = (url.searchParams.get('status') ?? '').toUpperCase();
    const branchId = url.searchParams.get('branchId');
    const dateRange = (url.searchParams.get('dateRange') ?? 'TODAY').toUpperCase();
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const page = normalizeAdminAttendanceDashboardMockPagination(url.searchParams.get('page'), 1, 100_000);
    const limit = normalizeAdminAttendanceDashboardMockPagination(url.searchParams.get('limit'), 10, 100);
    const now = new Date();
    const nowISO = format(now, 'yyyy-MM-dd');
    const { start, end } = rangeStartAndEnd(dateRange, now, startDate, endDate);
    const filtered = getCurrentAttendanceRecords().filter((record) => {
      const matchesText = !search || `${record.memberName} ${record.memberPhone}`.toLowerCase().includes(search);
      const matchesBranch = !branchId || branchId.toUpperCase() === 'ALL' || record.branchId === branchId;
      const matchesStatus = !status || status === 'ALL' || record.status.toUpperCase() === status;
      const day = new Date(`${record.date}T12:00:00Z`);
      const matchesDate = dateRange === 'TODAY' ? record.date === nowISO : day >= start && day <= end;
      return matchesText && matchesBranch && matchesStatus && matchesDate;
    });
    return paged(filtered, page, limit);
  }),

  http.get('*/api/v1/admin/attendance/summary', ({ request }) => {
    const url = new URL(request.url);
    const branchId = url.searchParams.get('branchId');
    const range = (url.searchParams.get('dateRange') ?? 'TODAY').toUpperCase();
    const { start, end } = rangeStartAndEnd(range, new Date(), url.searchParams.get('startDate'), url.searchParams.get('endDate'));
    const records = getCurrentAttendanceRecords().filter(
      (record) =>
        (!branchId || branchId.toUpperCase() === 'ALL' || record.branchId === branchId) &&
        new Date(`${record.date}T12:00:00.000Z`) >= start &&
        new Date(`${record.date}T12:00:00.000Z`) <= end,
    );
    const todayKey = format(new Date(), 'yyyy-MM-dd');
    const todayRecords = records.filter((record) => record.date === todayKey);
    const hourCounts = new Map<string, number>();
    for (const record of todayRecords) {
      if (!record.checkInTime) continue;
      const hour = format(new Date(record.checkInTime), 'HH:00');
      hourCounts.set(hour, (hourCounts.get(hour) ?? 0) + 1);
    }
    const peakHour = [...hourCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
    const summaryRecords = range === 'TODAY' ? todayRecords : records;
    const uniqueMembersThisMonth = new Set(
      getCurrentAttendanceRecords()
        .filter(
          (record) =>
            record.date.slice(0, 7) === todayKey.slice(0, 7) &&
            (!branchId || branchId.toUpperCase() === 'ALL' || record.branchId === branchId),
        )
        .map((record) => record.memberId),
    ).size;
    return ok({
      todayTotal: summaryRecords.length,
      todayPresent: summaryRecords.filter((record) => record.status === 'PRESENT').length,
      todayLate: summaryRecords.filter((record) => record.status === 'LATE').length,
      weeklyAverage: Math.round(records.length / Math.max(1, range === 'THIS_MONTH' ? Number(todayKey.slice(8, 10)) : 7)),
      peakHour,
      trendVsLastWeek: 0,
      uniqueMembersThisMonth,
    });
  }),

  http.get('*/api/v1/admin/attendance/trend', ({ request }) => {
    const url = new URL(request.url);
    const branchId = url.searchParams.get('branchId');
    const range = (url.searchParams.get('dateRange') ?? 'THIS_WEEK').toUpperCase();
    const { start, end } = rangeStartAndEnd(range, new Date(), url.searchParams.get('startDate'), url.searchParams.get('endDate'));
    const rows = getCurrentAttendanceRecords().filter(
      (record) =>
        (!branchId || branchId.toUpperCase() === 'ALL' || record.branchId === branchId) &&
        new Date(`${record.date}T12:00:00.000Z`) >= start &&
        new Date(`${record.date}T12:00:00.000Z`) <= end,
    );
    const counts = new Map<string, number>();
    rows.forEach((record) => counts.set(record.date, (counts.get(record.date) ?? 0) + 1));
    return ok([...counts.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count })));
  }),

  http.get('*/api/v1/admin/attendance/staff-options', () => {
    return ok(MOCK_STAFF_REFERENCE_OPTIONS);
  }),

  http.get('*/api/v1/admin/attendance/staff-records', ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const role = (url.searchParams.get('role') ?? 'ALL').toUpperCase();
    const branchName = url.searchParams.get('branchName') ?? 'ALL';
    const status = (url.searchParams.get('status') ?? 'ALL').toUpperCase();
    const page = normalizeAdminAttendanceDashboardMockPagination(url.searchParams.get('page'), 1, 100_000);
    const limit = normalizeAdminAttendanceDashboardMockPagination(url.searchParams.get('limit'), 10, 100);

    const filtered = staffAttendanceState.filter((rec) => {
      const matchSearch =
        !search || rec.name.toLowerCase().includes(search) || rec.role.toLowerCase().includes(search);
      const matchRole = role === 'ALL' || (role === 'MANAGER' ? rec.role === 'MANAGER' : rec.role !== 'MANAGER');
      const matchBranch = branchName.toUpperCase() === 'ALL' || rec.branchName === branchName;
      const matchStatus = status === 'ALL' || rec.status === status;
      return matchSearch && matchRole && matchBranch && matchStatus;
    });

    const safeLimit = Math.min(100, limit);
    const totalPages = Math.max(1, Math.ceil(filtered.length / safeLimit));
    const safePage = Math.min(totalPages, page);
    const start = (safePage - 1) * safeLimit;
    const pageItems = filtered.slice(start, start + safeLimit);

    return HttpResponse.json({
      success: true,
      message: 'Success',
      data: {
        items: pageItems,
        counts: {
          total: staffAttendanceState.length,
          present: staffAttendanceState.filter((r) => r.status === 'PRESENT').length,
          late: staffAttendanceState.filter((r) => r.status === 'LATE').length,
          onLeave: staffAttendanceState.filter((r) => r.status === 'ON_LEAVE').length,
        },
      },
      meta: {
        total: filtered.length,
        page: safePage,
        limit: safeLimit,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
      requestId: globalThis.crypto.randomUUID(),
    });
  }),

  http.post('*/api/v1/admin/attendance/staff-records', async ({ request }) => {
    const key = request.headers.get('Idempotency-Key')?.trim();
    if (!key) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Missing Idempotency-Key header.',
          data: null,
          error: 'BAD_REQUEST',
          errorCode: 'ERR_IDEMPOTENCY_REQUIRED',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: globalThis.crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const existingByKey = idempotencyStore.get(key);
    if (existingByKey) {
      return ok(existingByKey, `Manual attendance marked successfully for ${existingByKey.name} (${existingByKey.role}).`);
    }

    const body = asRecord(await parseRequestBody(request));
    const status = (body.status as StaffAttendanceRecord['status']) ?? 'PRESENT';
    const checkIn = String(body.checkInTime ?? '—');
    const checkOut = body.checkOutTime ? String(body.checkOutTime) : null;
    const duration = status === 'ON_LEAVE' ? '—' : checkOut ? computeDuration(checkIn, checkOut) : 'In Progress';

    const created: StaffAttendanceRecord = {
      id: globalThis.crypto.randomUUID(),
      staffId: typeof body.staffId === 'string' ? body.staffId : undefined,
      name: String(body.name ?? ''),
      role: body.role as StaffAttendanceRecord['role'],
      branchName: String(body.branchName ?? ''),
      shift: body.shift as StaffAttendanceRecord['shift'],
      checkInTime: checkIn,
      checkOutTime: checkOut,
      duration,
      status,
      date: String(body.date ?? ''),
      adminNotes: typeof body.adminNotes === 'string' ? body.adminNotes : null,
    };

    staffAttendanceState = [created, ...staffAttendanceState];
    idempotencyStore.set(key, created);

    return ok(
      created,
      `Manual attendance marked successfully for ${created.name} (${created.role}).`,
      StatusCodes.CREATED,
    );
  }),

  http.patch('*/api/v1/admin/attendance/staff-records/:id', async ({ params, request }) => {
    const key = request.headers.get('Idempotency-Key')?.trim();
    if (!key) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Missing Idempotency-Key header.',
          data: null,
          error: 'BAD_REQUEST',
          errorCode: 'ERR_IDEMPOTENCY_REQUIRED',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: globalThis.crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const existingByKey = idempotencyStore.get(key);
    if (existingByKey) {
      return ok(existingByKey, `Attendance punch updated successfully for ${existingByKey.name} (${existingByKey.role}).`);
    }

    const recordId = String(params.id ?? '');
    const index = staffAttendanceState.findIndex((item) => item.id === recordId);
    if (index === -1) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Staff attendance record not found.',
          data: null,
          error: 'NOT_FOUND',
          errorCode: 'ERR_NOT_FOUND',
          statusCode: StatusCodes.NOT_FOUND,
          requestId: globalThis.crypto.randomUUID(),
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }

    const current = staffAttendanceState[index]!;
    const body = asRecord(await parseRequestBody(request));
    const status = (body.status as StaffAttendanceRecord['status']) ?? current.status;
    const checkIn = typeof body.checkInTime === 'string' ? body.checkInTime : current.checkInTime;
    const checkOut = body.checkOutTime !== undefined ? (body.checkOutTime ? String(body.checkOutTime) : null) : current.checkOutTime;
    const duration = status === 'ON_LEAVE' ? '—' : checkOut ? computeDuration(checkIn, checkOut) : 'In Progress';
    const updated: StaffAttendanceRecord = {
      ...current,
      name: typeof body.name === 'string' ? body.name : current.name,
      role: (body.role as StaffAttendanceRecord['role']) ?? current.role,
      branchName: typeof body.branchName === 'string' ? body.branchName : current.branchName,
      shift: (body.shift as StaffAttendanceRecord['shift']) ?? current.shift,
      date: typeof body.date === 'string' ? body.date : current.date,
      status,
      checkInTime: checkIn,
      checkOutTime: checkOut,
      duration,
      adminNotes: typeof body.adminNotes === 'string' ? body.adminNotes : current.adminNotes,
    };

    staffAttendanceState[index] = updated;
    idempotencyStore.set(key, updated);
    return ok(updated, `Attendance punch updated successfully for ${updated.name} (${updated.role}).`);
  }),
];
