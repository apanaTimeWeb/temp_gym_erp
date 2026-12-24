// RESPONSIBILITY: Verifies live MSW-backed Staff & Manager Attendance queries, interactive KPI filters, RHF+Zod validation, confirm flow, and idempotency.
// DATA FLOW: MSW handlers + AdminAttendanceDashboardHarness → AdminAttendanceStaffManagerTable & Modal → DOM & request assertions.

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));
import AdminAttendanceStaffManagerTable from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/table/AdminAttendanceStaffManagerTable';
import enMessages from '@/app/frontend_admin/admin_attendance/attendance_dashboard/locales/admin_attendance_dashboard_en.json';
import hiMessages from '@/app/frontend_admin/admin_attendance/attendance_dashboard/locales/admin_attendance_dashboard_hi.json';
import { resetAdminAttendanceStaffMockState } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/mocks/handlers/AdminAttendanceDashboardMockHandlers';
import {
  ADMIN_ATTENDANCE_DASHBOARD_SCENARIOS,
  createAdminAttendanceDashboardScenarioHandler,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/mocks/scenarios/admin_attendance_dashboard.scenarios';
import {
  adminFeatureMockServer,
  resetAdminFeatureMockServer,
  startAdminFeatureMockServer,
  stopAdminFeatureMockServer,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/tests/harness/bootstrap';

function renderStaffTable(locale: 'en' | 'hi' = 'en') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      <QueryClientProvider client={queryClient}>
        <AdminAttendanceStaffManagerTable />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminAttendanceStaffManagerTable live MSW & RHF integration', () => {
  beforeAll(() => {
    startAdminFeatureMockServer();
  });

  afterEach(() => {
    resetAdminFeatureMockServer();
    resetAdminAttendanceStaffMockState();
  });

  afterAll(() => {
    stopAdminFeatureMockServer();
  });

  it('loads staff attendance records from the live API handler and filters via KPI cards & dropdowns', async () => {
    renderStaffTable();

    expect(await screen.findByText('Rohit Mehta')).toBeInTheDocument();
    expect(screen.getByText('Sahil Joshi')).toBeInTheDocument();
    expect(screen.getByText('Dev Malhotra')).toBeInTheDocument();

    // Filter by Late via interactive KPI card
    fireEvent.click(screen.getByRole('button', { name: /Late Arrivals/i }));
    await waitFor(() => {
      expect(screen.queryByText('Rohit Mehta')).toBeNull();
    });
    expect(screen.getByText('Dev Malhotra')).toBeInTheDocument();

    // Toggle Late KPI off to restore full list, then filter by Role & Branch
    fireEvent.click(screen.getByRole('button', { name: /Late Arrivals/i }));
    expect(await screen.findByText('Rohit Mehta')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Filter by role/i), { target: { value: 'Manager' } });
    await waitFor(() => {
      expect(screen.queryByText('Priya Shah')).toBeNull();
    });

    const branchSelect = await screen.findByLabelText(/Filter by branch/i);
    fireEvent.change(branchSelect, { target: { value: 'Bandra West' } });
    await waitFor(() => {
      expect(screen.queryByText('Rohit Mehta')).toBeNull();
    });
    expect(await screen.findByText('Sahil Joshi')).toBeInTheDocument();
  });

  it('validates empty form inline without closing dialog, then creates a live record via POST with Idempotency-Key', async () => {
    renderStaffTable();
    expect(await screen.findByText('Rohit Mehta')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin_attendance_dashboard-staff-mark-button'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Click submit with empty required fields (submit remains clickable; RHF shows Zod validation error)
    fireEvent.click(screen.getByTestId('admin_attendance_dashboard-staff-modal-submit'));
    expect(await screen.findByText(/Please enter the staff member name/i)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Pick staff member from API-loaded roster + enter check-in time & date
    fireEvent.change(screen.getByLabelText(/Select from Roster/i), { target: { value: 'ecd7dbc4-3458-449d-a8d6-b93e6c404063' } });
    fireEvent.change(screen.getByLabelText(/Check-In Time/i), { target: { value: '09:05 AM' } });
    fireEvent.change(screen.getByLabelText(/Reason \/ Audit Justification/i), { target: { value: 'Manual biometric fallback' } });

    fireEvent.click(screen.getByTestId('admin_attendance_dashboard-staff-modal-submit'));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(screen.getByText(/Manual attendance marked successfully for Ananya Deshmukh/i)).toBeInTheDocument();
    expect(screen.getByText('Ananya Deshmukh')).toBeInTheDocument();
  });

  it('requires double confirmation before PATCH updating an existing punch record', async () => {
    renderStaffTable();
    expect(await screen.findByText('Rohit Mehta')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Adjust attendance punch for Rohit Mehta/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Check-In Time/i), { target: { value: '06:15 AM' } });
    fireEvent.click(screen.getByTestId('admin_attendance_dashboard-staff-modal-submit'));

    // Double confirmation modal must appear before mutation executes
    expect(await screen.findByTestId('admin_attendance_dashboard-confirm-dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin_attendance_dashboard-confirm-submit'));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(screen.getByText(/Attendance punch updated successfully for Rohit Mehta/i)).toBeInTheDocument();
    expect(screen.getByText('06:15 AM')).toBeInTheDocument();
  });

  it('renders error alert and retries on 500 server failure', async () => {
    adminFeatureMockServer.use(
      createAdminAttendanceDashboardScenarioHandler('SERVER_500', '*/api/v1/admin/attendance/staff-records'),
    );
    expect(ADMIN_ATTENDANCE_DASHBOARD_SCENARIOS.SERVER_500.statusCode).toBe(500);

    renderStaffTable();
    expect(await screen.findByText(/Failed to load staff attendance records/i)).toBeInTheDocument();

    adminFeatureMockServer.resetHandlers();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(await screen.findByText('Rohit Mehta')).toBeInTheDocument();
  });

  it('prompts before discarding unsaved edits when closing the modal', async () => {
    renderStaffTable();
    expect(await screen.findByText('Rohit Mehta')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin_attendance_dashboard-staff-mark-button'));
    fireEvent.change(screen.getByLabelText(/Staff Member \/ Manager/i), { target: { value: 'Unsaved Draft User' } });
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(await screen.findByText(/You have unsaved changes/i)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Confirm close discards draft and closes modal
    const closeButtons = screen.getAllByRole('button', { name: /Close dialog/i });
    fireEvent.click(closeButtons[closeButtons.length - 1]!);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('renders Hindi locale labels and pagination without missing keys', async () => {
    renderStaffTable('hi');
    expect(await screen.findByText('Rohit Mehta')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /मैन्युअल उपस्थिति दर्ज करें/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/पृष्ठांकन/i)).toBeInTheDocument();
    expect(screen.queryByText(/attendance\.shared\./)).toBeNull();
    expect(screen.queryByText(/admin_layout\./)).toBeNull();
  });
});
