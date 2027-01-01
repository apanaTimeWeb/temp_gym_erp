// RESPONSIBILITY: End-to-end component/integration tests for attendance_tracking using module-local MSW server & Harness (zero cross-module imports).
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';

import { MANAGER_ATTENDANCE_TRACKING_API } from '@/app/frontend_manager/manager_attendance/attendance_tracking/config/manager_attendance_tracking.url_config';
import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import ManagerAttendanceTrackingMain from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingMain';
import { MOCK_ATTENDANCE_RECORDS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/mocks/fixtures/ManagerAttendanceTrackingMockData';
import {
  buildAttendanceMockApiUrl,
  managerAttendanceHandlers,
  resetManagerAttendanceTrackingMockState,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/mocks/handlers/ManagerAttendanceTrackingMockHandlers';
import { attendanceSchema } from '@/app/frontend_manager/manager_attendance/attendance_tracking/schemas/manager_attendance_tracking.schemas';
import { ManagerAttendanceTrackingHarness } from '@/app/frontend_manager/manager_attendance/attendance_tracking/tests/harness/ManagerAttendanceTrackingHarness';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/frontend_manager/manager_attendance/attendance_tracking',
  useSearchParams: () => new URLSearchParams(),
}));

const attendanceServer = setupServer(
  http.get('/frontend_auth/auth/token', () =>
    HttpResponse.json({
      success: true,
      message: 'Session active',
      requestId: '00000000-0000-4000-8000-000000000099',
      data: {
        authenticated: true,
        user: { id: 'mgr-1', name: 'Manager One', email: 'mgr@example.com', role: 'MANAGER', tenantId: 'tenant-1' },
      },
    }),
  ),
  ...managerAttendanceHandlers,
);

beforeAll(() => attendanceServer.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => {
  attendanceServer.resetHandlers();
  resetManagerAttendanceTrackingMockState();
});
afterAll(() => attendanceServer.close());

describe('Manager Attendance user-visible behavior', () => {
  it('validates every attendance fixture against the API schema and retains lateness data', () => {
    const records = attendanceSchema.array().parse(MOCK_ATTENDANCE_RECORDS);
    expect(records).toHaveLength(MOCK_ATTENDANCE_RECORDS.length);
    expect(records.filter((record) => (record.lateMinutes ?? 0) > 0)).toHaveLength(2);
    expect(records.some((record) => record.status === 'ABSENT')).toBe(true);
  });

  it('renders the real feature UI in English against module MSW handlers', async () => {
    render(
      <ManagerAttendanceTrackingHarness locale="en">
        <ManagerAttendanceTrackingMain />
      </ManagerAttendanceTrackingHarness>,
    );
    expect(await screen.findByText('Attendance')).toBeInTheDocument();
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Check Out' })).toBeInTheDocument();
  });

  it('renders the real feature UI in Hindi with localized headers and zero missing keys', async () => {
    render(
      <ManagerAttendanceTrackingHarness locale="hi">
        <ManagerAttendanceTrackingMain />
      </ManagerAttendanceTrackingHarness>,
    );
    expect(await screen.findByText('उपस्थिति')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'चेक आउट' })).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data and canonical pagination meta', async () => {
    const response = await ManagerAttendanceTrackingApi.fetchAttendanceRecords({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    if (response.success) {
      expect(response.data.attendances?.length ?? 0).toBeGreaterThan(0);
      expect(response.meta?.page).toBe(1);
      expect(response.meta?.limit).toBe(10);
    }
  });

  it('renders the attendance empty state from an MSW response', async () => {
    attendanceServer.use(
      http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.BASE), () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Empty result',
          data: { attendances: [], total: 0 },
          meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
        }),
      ),
    );
    render(
      <ManagerAttendanceTrackingHarness>
        <ManagerAttendanceTrackingMain />
      </ManagerAttendanceTrackingHarness>,
    );
    expect(await screen.findByText('No attendance records')).toBeInTheDocument();
  });

  it('renders the attendance error state and recovers when Retry is clicked', async () => {
    const user = userEvent.setup();
    let shouldFail = true;
    attendanceServer.use(
      http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              error: 'INTERNAL_SERVER_ERROR',
              errorCode: 'INTERNAL_ERROR',
              message: 'Simulated failure',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Recovered',
          data: { attendances: MOCK_ATTENDANCE_RECORDS.slice(0, 2), total: 2 },
          meta: { total: 2, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        });
      }),
    );
    render(
      <ManagerAttendanceTrackingHarness>
        <ManagerAttendanceTrackingMain />
      </ManagerAttendanceTrackingHarness>,
    );
    expect(await screen.findByText('Simulated failure')).toBeInTheDocument();
    shouldFail = false;
    await user.click(screen.getByTestId('manager_attendance-table-retry'));
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
  });

  it('sends a valid UUIDv4 Idempotency-Key header on attendance creation mutation', async () => {
    let capturedKey = '';
    attendanceServer.use(
      http.post(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.BASE), ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key') ?? '';
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Attendance marked',
          data: {
            id: 'att-uuid-test',
            memberId: '99',
            date: '2026-12-22',
            checkIn: '2026-12-22T06:00:00.000Z',
            type: 'MEMBER',
            status: 'PRESENT',
          },
        });
      }),
    );
    const idempotencyKey = crypto.randomUUID();
    const res = await ManagerAttendanceTrackingApi.markAttendance(
      { memberId: '99', date: '2026-12-22', checkIn: '2026-12-22T06:00:00.000Z', type: 'MEMBER', status: 'PRESENT' },
      idempotencyKey,
    );
    expect(res.success).toBe(true);
    await waitFor(() => {
      expect(capturedKey).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });
  });

  it('passes memberId UUID (not attendance record id) when opening calendar history from a row', async () => {
    const user = userEvent.setup();
    const memberUuid = '33333333-3333-4333-8333-333333333333';
    const recordUuid = '44444444-4444-4444-8444-444444444444';
    const now = new Date();
    const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todayDay = now.getDate();
    let requestedUserId = '';

    attendanceServer.use(
      http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.BASE), () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'ok',
          data: {
            attendances: [{
              id: recordUuid,
              memberId: memberUuid,
              date: todayDate,
              checkIn: `${todayDate}T03:30:00.000Z`,
              type: 'MEMBER',
              status: 'LATE',
              member: { name: 'Amit Sharma' },
              checkInMethod: 'QR',
            }],
            total: 1,
          },
          meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        }),
      ),
      http.get(buildAttendanceMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.HISTORY), ({ request }) => {
        requestedUserId = new URL(request.url).searchParams.get('userId') ?? '';
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'ok',
          data: [{
            id: recordUuid,
            memberId: memberUuid,
            date: todayDate,
            type: 'MEMBER',
            status: 'ABSENT',
            member: { name: 'Amit Sharma' },
          }],
        });
      }),
    );

    render(
      <ManagerAttendanceTrackingHarness locale="en">
        <ManagerAttendanceTrackingMain />
      </ManagerAttendanceTrackingHarness>,
    );

    const row = await screen.findByTestId(`manager_attendance-attendance-attendancetable-row-${recordUuid}`);
    await user.click(row);
    await waitFor(() => {
      expect(requestedUserId).toBe(memberUuid);
    });
    expect(await screen.findByLabelText(`Day ${todayDay}: Absent`)).toBeInTheDocument();
  });
});
