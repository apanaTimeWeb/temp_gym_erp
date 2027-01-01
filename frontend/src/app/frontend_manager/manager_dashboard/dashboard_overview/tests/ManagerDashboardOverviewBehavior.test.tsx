// RESPONSIBILITY: Integration tests verifying Manager Dashboard Overview behavior, empty/error states, Clear Search recovery, axe a11y, and Hindi localization.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { ManagerDashboardOverviewApi } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import ManagerDashboardOverviewMain from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewMain';
import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import hiMessages from '@/app/frontend_manager/manager_dashboard/dashboard_overview/locales/manager_dashboard_overview_hi.json';
import { MOCK_DASHBOARD_STATS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/mocks/ManagerDashboardOverviewMockData';
import { managerDashboardHandlers } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/mocks/ManagerDashboardOverviewMockHandlers';
import { ManagerDashboardOverviewHarness } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/tests/harness/ManagerDashboardOverviewHarness';

const authTokenHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    authenticated: true,
    user: {
      id: 'user-manager-1',
      name: 'Branch Manager',
      email: 'manager@smartgym.example',
      role: 'MANAGER',
      tenantId: 'tenant-demo-1',
      branchId: 'branch-main-1',
    },
  }),
);

const server = setupServer(authTokenHandler, ...managerDashboardHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Manager Dashboard user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    const { container } = render(
      <main>
        <ManagerDashboardOverviewHarness>
          <ManagerDashboardOverviewMain />
        </ManagerDashboardOverviewHarness>
      </main>,
    );
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    expect((await screen.findAllByText('John Doe')).length).toBeGreaterThan(0);
    const mobile = screen.getByTestId('manager_dashboard-dashboard-recent-members-mobile-list');
    const list = within(mobile).getByRole('list');
    expect(list.tagName).toBe('UL');
    expect(within(list).getAllByRole('listitem').every((item) => item.tagName === 'LI')).toBe(true);
    expect(screen.getByRole('heading', { name: 'Revenue Trends', level: 2 })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  }, 15000);

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerDashboardOverviewApi.fetchDashboardStats({ range: 'monthly' });
    expect(response.success).toBe(true);
    expect(response.data?.totalMembers).toBeGreaterThan(0);
  });

  it('renders dashboard empty collection states from an MSW empty response', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.STATS}`, () =>
        HttpResponse.json({
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Empty dashboard collections',
          data: {
            ...MOCK_DASHBOARD_STATS,
            recentMembers: [],
            totalRecentMembers: 0,
            recentPayments: [],
            pendingPaymentsList: [],
            expiringMemberships: [],
            memberGrowth: [],
            revenueChart: [],
            membersByPlan: [],
          },
          requestId: crypto.randomUUID(),
        }),
      ),
    );
    const { container } = render(
      <main>
        <ManagerDashboardOverviewHarness>
          <ManagerDashboardOverviewMain />
        </ManagerDashboardOverviewHarness>
      </main>,
    );
    expect((await screen.findAllByText('No members yet. Add your first member!')).length).toBeGreaterThan(0);
    const mobile = screen.getByTestId('manager_dashboard-dashboard-recent-members-mobile-list');
    expect(within(mobile).queryByRole('list')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Revenue Trends', level: 2 })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  }, 15000);

  it('renders the dashboard error state from an MSW failure and recovers via Retry button', async () => {
    let shouldFail = true;
    server.use(
      http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.STATS}`, () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Simulated failure',
              data: null,
              errorCode: 'INTERNAL_ERROR',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              requestId: crypto.randomUUID(),
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );
    const { container } = render(
      <main>
        <ManagerDashboardOverviewHarness>
          <ManagerDashboardOverviewMain />
        </ManagerDashboardOverviewHarness>
      </main>,
    );
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Simulated failure');
    expect((await axe(container)).violations).toEqual([]);

    shouldFail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
  });

  it('filters recent members via search and recovers via Clear Search button', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <ManagerDashboardOverviewHarness>
          <ManagerDashboardOverviewMain />
        </ManagerDashboardOverviewHarness>
      </main>,
    );
    expect((await screen.findAllByText('John Doe')).length).toBeGreaterThan(0);
    const search = await screen.findByPlaceholderText('Search members...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Member');
    expect((await screen.findAllByText(/No members matching/i, {}, { timeout: 3000 })).length).toBeGreaterThan(0);

    await user.click(screen.getByTestId('manager_dashboard-recent-members-clear-search'));
    expect(search).toHaveValue('');
    expect((await screen.findAllByText('John Doe', {}, { timeout: 3000 })).length).toBeGreaterThan(0);
  });

  it('renders Hindi locale headings and widgets cleanly', async () => {
    render(
      <main>
        <ManagerDashboardOverviewHarness locale="hi" messages={hiMessages}>
          <ManagerDashboardOverviewMain />
        </ManagerDashboardOverviewHarness>
      </main>,
    );
    expect(await screen.findByText('डैशबोर्ड')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'राजस्व के रुझान', level: 2 })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'हाल के सदस्य', level: 2 })).toBeInTheDocument();
  });

  it('rejects impossible custom date ranges with 400 and safely parses non-numeric page query params', async () => {
    const badDateRes = await fetch(
      `http://localhost${MANAGER_DASHBOARD_OVERVIEW_API.STATS}?range=custom&startDate=2026-02-31&endDate=2026-03-01`,
    );
    expect(badDateRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await badDateRes.json()).errorCode).toBe('DASHBOARD.OVERVIEW.INVALID_DATE_RANGE');

    const badPageRes = await fetch(
      `http://localhost${MANAGER_DASHBOARD_OVERVIEW_API.STATS}?recentMembersPage=abc&recentMembersLimit=0`,
    );
    expect(badPageRes.status).toBe(StatusCodes.OK);
    expect((await badPageRes.json()).data.recentMembers.length).toBeGreaterThan(0);
  });
});
