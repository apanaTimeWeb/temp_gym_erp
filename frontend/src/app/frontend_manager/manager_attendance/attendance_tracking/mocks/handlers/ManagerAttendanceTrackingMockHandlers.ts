// RESPONSIBILITY: Defines deterministic module-local MSW handlers with canonical ApiResponse<T> envelope symmetry and zero cross-module imports.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

import { MANAGER_ATTENDANCE_TRACKING_API } from '@/app/frontend_manager/manager_attendance/attendance_tracking/config/manager_attendance_tracking.url_config';
import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import { MOCK_ATTENDANCE_RECORDS, MOCK_ATTENDANCE_STATS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/mocks/fixtures/ManagerAttendanceTrackingMockData';
import { MANAGER_ATTENDANCE_TRACKING_MEMBER_SNAPSHOTS, MANAGER_ATTENDANCE_TRACKING_STAFF_SNAPSHOTS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/mocks/fixtures/ManagerAttendanceTrackingQrMockData';
import type { Attendance } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

const ATTENDANCE_LIMIT = 10;

let mockRecords = [...MOCK_ATTENDANCE_RECORDS];
let mockAttendanceIdCounter = 100;

export function buildAttendanceMockApiUrl(endpoint: string): RegExp {
  const escaped = endpoint
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:id/g, '[^/]+');
  return new RegExp(`${escaped}(?:\\?.*)?$`);
}

export function resetManagerAttendanceTrackingMockState(): void {
  mockRecords = [...MOCK_ATTENDANCE_RECORDS];
  mockAttendanceIdCounter = 100;
}

export const managerAttendanceHandlers = [
  http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const date = url.searchParams.get('date') || '';
    const startDate = url.searchParams.get('startDate') || '';
    const endDate = url.searchParams.get('endDate') || '';
    const status = (url.searchParams.get('status') || '').trim().toLowerCase();
    const type = url.searchParams.get('type') || '';
    const month = url.searchParams.get('month') || '';
    const page = Math.max(Number(url.searchParams.get('page') || '1'), 1);
    const limit = Math.max(Number(url.searchParams.get('limit') || String(ATTENDANCE_LIMIT)), 1);

    const filtered = mockRecords.filter((record) => {
      const name = record.member?.name || record.staff?.name || '';
      const matchesSearch = !search || name.toLowerCase().includes(search);
      const matchesDate = !date || record.date === date;
      const matchesStart = !startDate || record.date >= startDate;
      const matchesEnd = !endDate || record.date <= endDate;
      const matchesStatus = !status || status === 'all' || (record.status || '').toLowerCase() === status;
      const matchesType = !type || record.type === type;
      const matchesMonth = !month || record.date.slice(0, 7) === month;
      return matchesSearch && matchesDate && matchesStart && matchesEnd && matchesStatus && matchesType && matchesMonth;
    });

    const total = filtered.length;
    const totalPages = Math.max(0, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const paginated = filtered.slice(start, start + limit);

    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Fetched attendance records',
      data: { attendances: paginated, total },
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  }),

  http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.STATS), () => {
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Fetched stats',
      data: MOCK_ATTENDANCE_STATS,
    });
  }),

  http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.HISTORY), ({ request }) => {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const type = url.searchParams.get('type');
    const month = url.searchParams.get('month') || '';
    const filtered = mockRecords.filter(
      (r) =>
        r.type === type &&
        (!month || r.date.slice(0, 7) === month) &&
        (type === 'MEMBER' ? String(r.memberId) === userId : String(r.staffId) === userId),
    );
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Fetched history',
      data: filtered,
    });
  }),

  http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.MEMBERS), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const statusFilter = (url.searchParams.get('status') || '').trim().toUpperCase();
    if (search === 'demo-active') {
      const demo = MANAGER_ATTENDANCE_TRACKING_MEMBER_SNAPSHOTS.find((m) => m.status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ACTIVE);
      if (demo) return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Fetched attendance members', data: { members: [demo] } });
    }
    if (search === 'demo-expired') {
      const demo = MANAGER_ATTENDANCE_TRACKING_MEMBER_SNAPSHOTS.find((m) => m.status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.EXPIRED);
      if (demo) return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Fetched attendance members', data: { members: [demo] } });
    }
    const members = MANAGER_ATTENDANCE_TRACKING_MEMBER_SNAPSHOTS.filter((member) => {
      const matchesSearch = !search || member.id.toLowerCase().includes(search) || member.name.toLowerCase().includes(search) || member.phone.includes(search);
      const matchesStatus = !statusFilter || member.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
    if (search && members.length === 0) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.NOT_FOUND,
          message: 'Member not found',
          data: null,
          error: 'NOT_FOUND',
          errorCode: 'ATTENDANCE.MEMBER.NOT_FOUND',
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Fetched attendance members',
      data: { members },
    });
  }),

  http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.STAFF), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const staff = MANAGER_ATTENDANCE_TRACKING_STAFF_SNAPSHOTS.filter(
      (member) =>
        !search ||
        member.id.toLowerCase().includes(search) ||
        member.name.toLowerCase().includes(search) ||
        member.role.toLowerCase().includes(search),
    );
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Fetched attendance staff',
      data: { staff },
    });
  }),

  http.post(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.BASE), async ({ request }) => {
    const body = (await request.json()) as {
      memberId?: string;
      staffId?: string;
      date: string;
      checkIn?: string;
      type: 'MEMBER' | 'STAFF';
      status?: 'PRESENT' | 'LATE' | 'LEAVE' | 'ABSENT';
      sessionType?: 'General' | 'PT' | 'Class';
      checkInMethod?: 'QR' | 'Manual' | 'Biometric';
    };
    const duplicate = mockRecords.some(
      (record) =>
        record.date === body.date &&
        (body.type === 'MEMBER'
          ? String(record.memberId) === String(body.memberId)
          : String(record.staffId) === String(body.staffId)),
    );
    if (duplicate) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.CONFLICT,
          message: 'Attendance already marked for this date',
          data: null,
          error: 'CONFLICT',
          errorCode: 'ATTENDANCE.RECORD.DUPLICATE',
        },
        { status: StatusCodes.CONFLICT },
      );
    }

    const memberSnap = body.memberId
      ? MANAGER_ATTENDANCE_TRACKING_MEMBER_SNAPSHOTS.find((m) => m.id === body.memberId)
      : undefined;
    const staffSnap = body.staffId
      ? MANAGER_ATTENDANCE_TRACKING_STAFF_SNAPSHOTS.find((s) => s.id === body.staffId)
      : undefined;

    const newRecord: Attendance = {
      id: `att-${mockAttendanceIdCounter++}`,
      ...(body.memberId ? { memberId: body.memberId } : {}),
      ...(body.staffId ? { staffId: body.staffId } : {}),
      date: body.date,
      ...(body.checkIn ? { checkIn: body.checkIn } : {}),
      type: body.type,
      status: body.status ?? MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT,
      ...(body.sessionType ? { sessionType: body.sessionType } : {}),
      ...(body.checkInMethod ? { checkInMethod: body.checkInMethod } : {}),
      ...(memberSnap ? { member: { name: memberSnap.name } } : {}),
      ...(staffSnap ? { staff: { name: staffSnap.name } } : {}),
    };
    mockRecords = [newRecord, ...mockRecords];
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Attendance marked',
      data: newRecord,
    });
  }),

  http.post(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.CHECKOUT(':id')), ({ params }) => {
    const id = String(params.id ?? '');
    const idx = mockRecords.findIndex((record) => record.id === id);
    if (idx < 0) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.NOT_FOUND,
          message: 'Attendance record not found',
          data: null,
          error: 'NOT_FOUND',
          errorCode: 'ATTENDANCE.RECORD.NOT_FOUND',
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    const updated: Attendance = { ...mockRecords[idx]!, checkOut: '18:00', durationMinutes: 60 };
    mockRecords[idx] = updated;
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Checked out successfully',
      data: updated,
    });
  }),
];
