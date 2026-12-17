// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_ATTENDANCE_TRACKING_API } from '@/app/frontend_manager/manager_attendance/attendance_tracking/config/manager_attendance_tracking.url_config';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';



import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import ManagerAttendanceTrackingMain from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingMain';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

import { MOCK_ATTENDANCE_RECORDS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/mocks/fixtures/ManagerAttendanceTrackingMockData';
import { attendanceSchema } from '@/app/frontend_manager/manager_attendance/attendance_tracking/schemas/manager_attendance_tracking.schemas';

describe('Manager Attendance user-visible behavior', () => {
  it('validates every attendance fixture against the API schema and retains lateness data', () => {
    const records = attendanceSchema.array().parse(MOCK_ATTENDANCE_RECORDS);
    expect(records).toHaveLength(MOCK_ATTENDANCE_RECORDS.length);
    expect(records.filter(record => (record.lateMinutes ?? 0) > 0)).toHaveLength(2);
    expect(records.some(record => record.status === 'ABSENT')).toBe(true);
  });
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerAttendanceTrackingMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Attendance')).toBeInTheDocument();
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerAttendanceTrackingApi.fetchAttendanceRecords({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.attendances?.length ?? 0).toBeGreaterThan(0);
  });
it('renders the attendance empty state from an MSW response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.BASE), () => HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { attendances: [], total: 0, page: 1, limit: 10 } }))
    );
    render(<ManagerMocksTestProviders><ManagerAttendanceTrackingMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('No attendance records')).toBeInTheDocument();
  });

  it('renders the attendance error state from an MSW failure', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_ATTENDANCE_TRACKING_API.BASE), () => HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Simulated failure', data: null }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR }))
    );
    render(<ManagerMocksTestProviders><ManagerAttendanceTrackingMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText(/Simulated failure|Unable to complete/i)).toBeInTheDocument();
  });

  it('proves attendance search changes the rendered dataset through the real UI', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerAttendanceTrackingMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    const search = await screen.findByPlaceholderText(/Search/i);
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Member', { delay: 1 });
    expect(await screen.findByText('No attendance records', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByText('Rahul Sharma')).not.toBeInTheDocument();
  }, 10000);

});
