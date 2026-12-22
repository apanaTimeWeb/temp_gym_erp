// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_PT_ASSIGNMENTS_API } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/config/manager_pt_assignments.url_config';
import { StatusCodes } from 'http-status-codes';
import { render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-1', branchId: null },
  }),
}));

import { ManagerPtAssignmentsApi } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.api';
import ManagerPTMain from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/components/ManagerPtAssignmentsMain';
import { managerPtHandlers, resetManagerPtAssignmentsMockState } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/mocks/handlers/ManagerPtAssignmentsMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerPtHandlers);
  resetManagerPtAssignmentsMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('Manager PT user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerPTMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Personal Training')).toBeInTheDocument();
    expect(await screen.findByText('Kickstarter PT')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerPtAssignmentsApi.fetchPackages();
    expect(response.success).toBe(true);
    expect(response.data?.length ?? 0).toBeGreaterThan(0);
  });
  it('renders the PT package empty state from an MSW response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_PT_ASSIGNMENTS_API.PACKAGES), () => HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'Empty result', data: [] }))
    );
    render(<ManagerMocksTestProviders><ManagerPTMain /></ManagerMocksTestProviders>);
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('tab', { name: 'PT Packages' }));
    expect(await screen.findByText('No PT packages configured yet.')).toBeInTheDocument();
  });

  it('renders the PT error state and recovers cleanly on Try Again', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_PT_ASSIGNMENTS_API.KPIS), () => {
        if (shouldFail) {
          return HttpResponse.json({ success: false, message: 'Simulated failure', data: null, errorCode: 'INTERNAL_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
        }
        return HttpResponse.json({
          requestId: crypto.randomUUID(),
          success: true,
          message: 'KPIs fetched',
          data: { totalActiveAssignments: 42, sessionsScheduledToday: 18, packagesExpiringSoon: 7, monthlyPtRevenue: 24500000 },
        });
      }),
    );
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerPTMain /></ManagerMocksTestProviders>);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Simulated failure/i);

    shouldFail = false;
    await user.click(screen.getByTestId('manager_pt-manager-pt-main-retry'));
    expect(await screen.findByText('42')).toBeInTheDocument();
  });

  it('proves PT assignment search filters dataset and Clear Search restores rows', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerPTMain /></ManagerMocksTestProviders>);
    await user.click(await screen.findByRole('tab', { name: 'Active Assignments' }));
    expect(await screen.findAllByText('Karan Malhotra')).not.toHaveLength(0);

    const search = await screen.findByPlaceholderText('Search...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Assignment');
    expect(await screen.findByText('No active assignments')).toBeInTheDocument();

    await user.click(await screen.findByTestId('manager_pt-assignments-clear-search'));
    expect(search).toHaveValue('');
    expect(await screen.findAllByText('Karan Malhotra')).not.toHaveLength(0);
  });

  it('catches failed Mark Session confirmation and reverts optimistic tracker status on 500 error', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    managerMswServer.use(
      http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_PT_ASSIGNMENTS_API.ASSIGNMENTS}/:id/complete-session`), () =>
        HttpResponse.json(
          { success: false, message: 'Session update rejected by server', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        ),
      ),
    );

    render(<ManagerMocksTestProviders><ManagerPTMain /></ManagerMocksTestProviders>);
    await user.click(await screen.findByRole('tab', { name: 'Active Assignments' }));
    expect(await screen.findByText('22/24')).toBeInTheDocument();

    // Test table mark session button with confirmation modal + error resilience
    await user.click(screen.getByTestId('manager_pt-pt-managerptassignmentstable-button-completed-asg-1'));
    const dialog = await screen.findByRole('dialog');
    const buttons = within(dialog).getAllByRole('button');
    await user.click(buttons[buttons.length - 1]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('22/24')).toBeInTheDocument();

    // Test Sessions Tracker Mark Done rollback on failure
    const trackerCard = screen.getByTestId('manager_pt-sessions-tracker-card');
    const markDoneButtons = within(trackerCard).getAllByRole('button', { name: 'Mark Done' });
    await user.click(markDoneButtons[0]);
    await waitFor(() => {
      expect(within(trackerCard).getAllByRole('button', { name: 'Mark Done' }).length).toBeGreaterThanOrEqual(markDoneButtons.length);
    });
  });

  it('supports keyboard ArrowRight navigation across tabs', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerPTMain /></ManagerMocksTestProviders>);
    const dashboardTab = await screen.findByRole('tab', { name: 'PT Dashboard' });
    dashboardTab.focus();
    await user.keyboard('{ArrowRight}');
    const assignmentsTab = screen.getByRole('tab', { name: 'Active Assignments' });
    expect(assignmentsTab).toHaveAttribute('aria-selected', 'true');
    expect(assignmentsTab).toHaveFocus();
  });

});
