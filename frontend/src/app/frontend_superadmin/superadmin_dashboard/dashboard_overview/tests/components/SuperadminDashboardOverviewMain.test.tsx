import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminDashboardOverviewMain from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/dashboard_overview_main/SuperadminDashboardOverviewMain';
import { MOCK_SUPERADMIN_DASHBOARD_DATA } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/mocks/fixtures/SuperadminDashboardOverviewMockFixtures';

const mockUseDashboardMain = vi.fn();

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en-IN',
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/frontend_superadmin/superadmin_dashboard/dashboard_overview',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="mock-apex-chart" />,
}));

vi.mock(
  '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverviewMain',
  () => ({
    useSuperadminDashboardOverviewMain: () => mockUseDashboardMain(),
  })
);

describe('SuperadminDashboardOverviewMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeleton while dashboard query is pending', () => {
    mockUseDashboardMain.mockReturnValue({
      isPending: true,
      isError: false,
      retryDashboard: vi.fn(),
      apiData: undefined,
      timeRange: 'this_month',
    });
    render(<SuperadminDashboardOverviewMain />);
    expect(screen.getByTestId('superadmin_dashboard-superadmin-dashboard-main-page')).toBeInTheDocument();
  });

  it('renders error alert and invokes retryDashboard on button click', () => {
    const retryDashboard = vi.fn();
    mockUseDashboardMain.mockReturnValue({
      isPending: false,
      isError: true,
      retryDashboard,
      apiData: undefined,
      timeRange: 'this_month',
    });
    render(<SuperadminDashboardOverviewMain />);
    expect(screen.getByRole('alert')).toHaveTextContent('ui.failed_to_load_dashboard_ba720cf');
    fireEvent.click(screen.getByRole('button', { name: 'actions.retry' }));
    expect(retryDashboard).toHaveBeenCalledTimes(1);
  });

  it('renders loaded KPI grid, header, charts, and recent onboards', () => {
    mockUseDashboardMain.mockReturnValue({
      isPending: false,
      isError: false,
      retryDashboard: vi.fn(),
      apiData: MOCK_SUPERADMIN_DASHBOARD_DATA,
      timeRange: 'this_month',
    });
    render(<SuperadminDashboardOverviewMain />);
    expect(screen.getByTestId('superadmin_dashboard-superadmin-dashboard-main-page-ready')).toBeInTheDocument();
    expect(screen.getByTestId('superadmin-dashboard-kpi-monthly-recurring-revenue')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ui.saas_overview_f778888');
  });
});
