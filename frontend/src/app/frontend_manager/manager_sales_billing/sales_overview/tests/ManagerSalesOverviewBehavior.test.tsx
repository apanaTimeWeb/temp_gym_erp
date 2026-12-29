// RESPONSIBILITY: Exercises sales overview workflows through the real feature UI and MSW transport boundary.
import { MANAGER_SALES_OVERVIEW_API } from '@/app/frontend_manager/manager_sales_billing/sales_overview/config/manager_sales_overview.url_config';
import { screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, beforeAll, afterAll, afterEach, beforeEach, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'manager-test-1', tenantId: 'tenant-test-1', role: 'MANAGER' },
  }),
}));

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerSalesOverviewApi } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.api';
import ManagerSalesOverviewMain from '@/app/frontend_manager/manager_sales_billing/sales_overview/components/ManagerSalesOverviewMain';
import { resetManagerSalesOverviewMockScenarioState } from '@/app/frontend_manager/manager_sales_billing/sales_overview/mocks/handlers/ManagerSalesOverviewMockHandlers';
import { useManagerSalesOverviewUiStore } from '@/app/frontend_manager/manager_sales_billing/sales_overview/state/useManagerSalesOverviewUiStore';
import { renderManagerSalesOverview } from '@/app/frontend_manager/manager_sales_billing/sales_overview/tests/harness/bootstrap';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetManagerSalesOverviewMockScenarioState();
  useManagerSalesOverviewUiStore.setState({ search: '', toast: null });
});
afterEach(() => {
  managerMswServer.resetHandlers();
  useManagerSalesOverviewUiStore.setState({ search: '', toast: null });
});
afterAll(() => managerMswServer.close());

describe('Manager Sales user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    renderManagerSalesOverview(<ManagerSalesOverviewMain />);
    expect(await screen.findByText('Payment & Billing')).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: 'Membership Report' })).toBeInTheDocument();
  });

  it('returns request IDs and preserves membership report pagination metadata', async () => {
    const response = await ManagerSalesOverviewApi.fetchMembershipReport({ page: '1', limit: '2' });
    expect(response.success).toBe(true);
    if (!response.success) return;
    expect(response.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(response.data.report).toHaveLength(2);
    expect(response.data.total).toBe(4);
    expect(response.data.page).toBe(1);
    expect(response.data.limit).toBe(2);
  });

  it('applies search and server-exact pagination metadata consistently across membership and payment endpoints', async () => {
    const pendingPage1 = await ManagerSalesOverviewApi.fetchPendingPayments({ search: 'Amit', page: '1', limit: '1' });
    expect(pendingPage1.success).toBe(true);
    if (pendingPage1.success) {
      expect(pendingPage1.data.members.map((member) => member.name)).toEqual(['Amit Kumar']);
      expect(pendingPage1.data.total).toBe(200000);
      expect(pendingPage1.data.totalCount).toBe(1);
      expect(pendingPage1.data.page).toBe(1);
      expect(pendingPage1.data.limit).toBe(1);
    }

    const pendingPage2 = await ManagerSalesOverviewApi.fetchPendingPayments({ search: 'Amit', page: '2', limit: '1' });
    expect(pendingPage2.success).toBe(true);
    if (pendingPage2.success) {
      expect(pendingPage2.data.members).toEqual([]);
      expect(pendingPage2.data.total).toBe(200000);
      expect(pendingPage2.data.totalCount).toBe(1);
    }

    const allMemberships = await ManagerSalesOverviewApi.fetchAllMemberships({ search: 'priya', page: '1', limit: '10' });
    expect(allMemberships.success).toBe(true);
    if (allMemberships.success) {
      expect(allMemberships.data.members.map((member) => member.name)).toEqual(['Priya Singh']);
      expect(allMemberships.data.total).toBe(1);
    }
  });

  it.each([
    ['SERVER_500', StatusCodes.INTERNAL_SERVER_ERROR],
    ['TIMEOUT', StatusCodes.REQUEST_TIMEOUT],
    ['UNAUTHORIZED', StatusCodes.UNAUTHORIZED],
  ] as const)('executes the %s mock scenario with its failure envelope', async (scenario, statusCode) => {
    const response = await ManagerSalesOverviewApi.fetchMembershipReport({ scenario });
    expect(response.success).toBe(false);
    if (!response.success) {
      expect(response.statusCode).toBe(statusCode);
      expect(response.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    }
  });

  it('renders the membership-report empty state from a valid empty API response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_SALES_OVERVIEW_API.MEMBERSHIP_REPORT), () => HttpResponse.json({ success: true, message: 'Empty result', data: { report: [], totals: { activeCount: 0, revenue: 0, totalReceivable: 0, totalReceived: 0, remaining: 0, refunds: 0 }, total: 0, page: 1, limit: 10 }, requestId: crypto.randomUUID() }))
    );
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    renderManagerSalesOverview(<ManagerSalesOverviewMain />);
    await user.click(await screen.findByRole('tab', { name: 'Membership Report' }));
    expect(await screen.findByText('No membership report data')).toBeInTheDocument();
  });

  it('announces a membership-report API failure and exposes a retry action', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_SALES_OVERVIEW_API.MEMBERSHIP_REPORT), () => HttpResponse.json({ success: false, message: 'Simulated failure', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() }, { status: StatusCodes.INTERNAL_SERVER_ERROR }))
    );
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    renderManagerSalesOverview(<ManagerSalesOverviewMain />);
    await user.click(await screen.findByRole('tab', { name: 'Membership Report' }));
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
    expect(await screen.findByRole('button', { name: 'Try Again' })).toBeInTheDocument();
  });

  it('filters the membership report by member name and returns an empty result for no match', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    renderManagerSalesOverview(<ManagerSalesOverviewMain />);
    await user.click(await screen.findByRole('tab', { name: 'Membership Report' }));
    const search = await screen.findByPlaceholderText('Search...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Member');
    expect(await screen.findByText('No membership report data')).toBeInTheDocument();
  });

  it('executes the catalog retry scenario as a failure followed by success', async () => {
    const first = await ManagerSalesOverviewApi.fetchMembershipReport({ scenario: 'RETRY' });
    expect(first.success).toBe(false);
    if (first.success) return;
    expect(first.statusCode).toBe(StatusCodes.SERVICE_UNAVAILABLE);
    const second = await ManagerSalesOverviewApi.fetchMembershipReport({ scenario: 'RETRY' });
    expect(second.success).toBe(true);
    if (!second.success) return;
    expect(second.data.report.length).toBeGreaterThan(0);
  });

  it('recovers from a 500 membership-report error via Retry and clears All Memberships search filters cleanly', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let calls = 0;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_SALES_OVERVIEW_API.MEMBERSHIP_REPORT), () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json({
            success: false,
            message: 'Temporary report failure',
            data: null,
            errorCode: 'SERVER_ERROR',
            statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            requestId: crypto.randomUUID(),
          }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
        }
        return HttpResponse.json({
          success: true,
          message: 'Recovered',
          requestId: crypto.randomUUID(),
          data: {
            report: [{ id: 1, plan: 'Recovered Gold', receivable: 500000, received: 500000, remaining: 0, refund: 0 }],
            totals: { activeCount: 1, revenue: 500000, totalReceivable: 500000, totalReceived: 500000, remaining: 0, refunds: 0 },
            total: 1,
            page: 1,
            limit: 10,
          },
        });
      }),
    );

    renderManagerSalesOverview(<ManagerSalesOverviewMain />);
    await user.click(await screen.findByTestId('manager_sales-content-retry'));
    await user.click(await screen.findByRole('tab', { name: 'Membership Report' }));
    expect(await screen.findByText('Recovered Gold')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'All Memberships' }));
    const search = await screen.findByPlaceholderText('Search...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Member');
    expect(await screen.findByTestId('manager_sales-empty-clear-filters')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_sales-empty-clear-filters'));
    expect(await screen.findByText('Priya Singh')).toBeInTheDocument();
  });

  it('renders Pending Payments cleanly when selected', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    renderManagerSalesOverview(<ManagerSalesOverviewMain />);
    await user.click(await screen.findByRole('tab', { name: 'Pending Payments' }));
    expect(await screen.findByText('Amit Kumar')).toBeInTheDocument();
  });
});
