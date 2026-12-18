import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminReportsCrossDomainOverview from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/components/AdminReportsCrossDomainOverview';
import { useAdminReportsCrossDomainOverview } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/hooks/useAdminReportsCrossDomainOverview';
import { ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE, ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/mocks/fixtures/AdminReportsCrossDomainOverviewMockFixtures';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
  useLocale: () => 'en',
}));

vi.mock('next/dynamic', () => ({
  default: () => function MockApexChart() {
    return <div data-testid="mock-apex-chart" />;
  },
}));

vi.mock('@/app/frontend_admin/admin_reports/reports_cross_domain_overview/hooks/useAdminReportsCrossDomainOverview', () => ({
  useAdminReportsCrossDomainOverview: vi.fn(),
}));

describe('AdminReportsCrossDomainOverview', () => {
  it('renders loading skeleton while overview query is pending', () => {
    vi.mocked(useAdminReportsCrossDomainOverview).mockReturnValue({
      activeChartTab: 'financial',
      setActiveChartTab: vi.fn(),
      overview: null,
      isPending: true,
      isFetching: true,
      isError: false,
      refetch: vi.fn(),
    });

    render(<AdminReportsCrossDomainOverview />);
    expect(screen.getByTestId('admin_reports_cross_domain_overview-loading')).toHaveAttribute('aria-busy', 'true');
  });

  it('renders accessible error alert and triggers refetch on retry', () => {
    const refetch = vi.fn();
    vi.mocked(useAdminReportsCrossDomainOverview).mockReturnValue({
      activeChartTab: 'financial',
      setActiveChartTab: vi.fn(),
      overview: null,
      isPending: false,
      isFetching: false,
      isError: true,
      refetch,
    });

    render(<AdminReportsCrossDomainOverview />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin_reports_cross_domain_overview-retry'));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renders explicit empty status when analytics arrays are empty', () => {
    vi.mocked(useAdminReportsCrossDomainOverview).mockReturnValue({
      activeChartTab: 'financial',
      setActiveChartTab: vi.fn(),
      overview: ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE,
      isPending: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    });

    render(<AdminReportsCrossDomainOverview />);
    expect(screen.getByTestId('admin_reports_cross_domain_overview-empty')).toHaveAttribute('role', 'status');
  });

  it('renders live executive KPIs, chart, branch benchmarks, and report links', () => {
    const setActiveChartTab = vi.fn();
    vi.mocked(useAdminReportsCrossDomainOverview).mockReturnValue({
      activeChartTab: 'financial',
      setActiveChartTab,
      overview: ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE,
      isPending: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    });

    render(<AdminReportsCrossDomainOverview />);
    expect(screen.getByText('Andheri East')).toBeInTheDocument();
    expect(screen.getByTestId('mock-apex-chart')).toBeInTheDocument();
    expect(screen.getAllByRole('progressbar')).toHaveLength(4);

    fireEvent.click(screen.getByRole('button', { name: 'reports_cross_domain_overview.chartTabs.attendance' }));
    expect(setActiveChartTab).toHaveBeenCalledWith('attendance');
  });
});
