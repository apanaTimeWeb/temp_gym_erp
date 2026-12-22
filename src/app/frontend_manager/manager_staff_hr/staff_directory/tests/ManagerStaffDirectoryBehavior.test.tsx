// RESPONSIBILITY: Verifies live-like MSW behavioral flows for Staff Directory (load, 500 error recovery, Clear Filters, and idempotency retry).
import { HttpResponse, http } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'gym-1', branchId: null } }),
}));
import StaffDirectoryMain from '@/app/frontend_manager/manager_staff_hr/staff_directory/components/ManagerStaffDirectoryMain';
import { MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API } from '@/app/frontend_manager/manager_staff_hr/staff_directory/config/manager_staff_hr_staff_directory.url_config';
import { managerHrHandlers, resetManagerStaffDirectoryMockState } from '@/app/frontend_manager/manager_staff_hr/staff_directory/mocks/handlers/ManagerStaffDirectoryMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerHrHandlers);
  resetManagerStaffDirectoryMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('StaffDirectoryMain behavioral flows', () => {
  it('surfaces backend 500 error and recovers on Retry click', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, message: 'Staff query failure', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          message: 'Staff fetched',
          data: { staff: [], total: 0 },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <StaffDirectoryMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByTestId('manager_hr-staff-directory-table-error')).toBeInTheDocument();
    shouldFail = false;
    await user.click(screen.getByTestId('manager_hr-staff-directory-table-retry'));
    expect((await screen.findAllByTestId('manager_hr-hr-staff-empty-state')).length).toBeGreaterThan(0);
  });

  it('supports Clear Filters recovery when search returns no matching staff', async () => {
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <StaffDirectoryMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByTestId('manager_hr-hr-managerhrstafftable-row-s1')).toBeInTheDocument();
    const searchInput = screen.getByTestId('manager_hr-staff-directory-search');
    await user.type(searchInput, 'ZZZ-NO-MATCH', { delay: 1 });

    const clearButtons = await screen.findAllByTestId('manager_hr-staff-directory-empty-clear-filters');
    await user.click(clearButtons[0]!);

    expect(searchInput).toHaveValue('');
    expect(await screen.findByTestId('manager_hr-hr-managerhrstafftable-row-s1')).toBeInTheDocument();
  });

  it('reuses identical Idempotency-Key across retry of Add Staff failure', async () => {
    const user = userEvent.setup();
    const capturedKeys: string[] = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE), async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            { success: false, message: 'Duplicate gateway failure', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          message: 'Staff member created',
          data: {
            id: 'stf-900',
            name: String(body.name ?? 'Rohan Sharma'),
            email: String(body.email ?? 'rohan@example.com'),
            phone: String(body.phone ?? '9876543210'),
            role: String(body.role ?? 'General Trainer'),
            salary: Number(body.salary ?? 3000000),
            branch: 'Main Branch',
            gender: String(body.gender ?? 'MALE'),
            joinDate: '2026-06-01T00:00:00.000Z',
            isActive: true,
          },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <StaffDirectoryMain />
      </ManagerMocksTestProviders>,
    );

    await user.click(await screen.findByTestId('manager_hr-staff-directory-add-staff'));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();

    await user.type(screen.getByTestId('manager_hr-hr-managerhrstaffmodal-input-edit-staff-0'), 'Rohan Sharma');
    await user.type(screen.getByTestId('manager_hr-hr-managerhrstaffmodal-input-edit-staff-1'), 'rohan@example.com');
    await user.type(screen.getByTestId('manager_hr-hr-managerhrstaffmodal-input-edit-staff-2'), '9876543210');

    const roleTrigger = screen.getByRole('combobox', { name: 'Role' });
    await user.click(roleTrigger);
    await user.click(await screen.findByRole('option', { name: 'General Trainer' }));

    const submitBtn = screen.getByTestId('manager_hr-manager-hr-staff-modal-button-submit');
    await user.click(submitBtn);
    expect((await screen.findAllByText('Duplicate gateway failure')).length).toBeGreaterThan(0);

    await user.click(submitBtn);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0].length).toBeGreaterThan(0);
    expect(capturedKeys[0]).toBe(capturedKeys[1]);
  });
});
