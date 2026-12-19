import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminAnalyticsReportsCenterMain from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/reports_center_main/SuperadminAnalyticsReportsCenterMain';
import { useSuperadminAnalyticsReportsCenterMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterMain';
import { MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/mocks/fixtures/SuperadminAnalyticsReportsCenterMockFixtures';
import SuperadminAnalyticsReportsCenterHarness from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/tests/harness/SuperadminAnalyticsReportsCenterHarness';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(''),
}));

vi.mock('next/dynamic', () => ({
  default: () => function MockDynamicChart() {
    return <div data-testid="mock-revenue-chart" />;
  },
}));

vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterMain', () => ({
  useSuperadminAnalyticsReportsCenterMain: vi.fn(),
}));

const createMockVm = (): ReturnType<typeof useSuperadminAnalyticsReportsCenterMain> => ({
  tab: 'revenue' as const,
  setTab: vi.fn(),
  datePreset: 'THIS_MONTH',
  dateFrom: '2026-09-01',
  dateTo: '2026-09-30',
  searchQuery: '',
  planFilter: 'ALL',
  setSearch: vi.fn(),
  setPlanFilter: vi.fn(),
  handleDateChange: () => vi.fn(),
  handlePresetChange: vi.fn(),
  revenueData: MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE,
  cancellationsData: [{ id: 'c1', gymName: 'Alpha', ownerName: 'Owner', plan: 'PRO', cancelledAt: '2026-09-10', reason: 'Price', mrr: 50000, daysActive: 40 }],
  healthData: [{ id: 'h1', gymName: 'Beta', plan: 'PRO', score: 88, grade: 'A' as const, memberCount: 120, lastLogin: '2026-09-15', paymentHealth: 'GOOD' as const, featureUsage: 80, supportTickets: 0 }],
  totalMRR: 24800000,
  totalCancelledRevenue: 50000,
  avgHealthScore: 88,
  incomeChangePercent: 6.9,
  avgDaysActive: 40,
  revenueQuery: { isPending: false, isError: false, refetch: vi.fn() } as unknown as ReturnType<typeof useSuperadminAnalyticsReportsCenterMain>['revenueQuery'],
  cancellationsQuery: { isPending: false, isError: false, refetch: vi.fn() } as unknown as ReturnType<typeof useSuperadminAnalyticsReportsCenterMain>['cancellationsQuery'],
  healthQuery: { isPending: false, isError: false, refetch: vi.fn() } as unknown as ReturnType<typeof useSuperadminAnalyticsReportsCenterMain>['healthQuery'],
  isPending: false,
  isError: false,
  retryRevenue: vi.fn(),
  retryCancellations: vi.fn(),
  retryHealth: vi.fn(),
  retryAll: vi.fn(),
  handleExportCSV: vi.fn(),
  handleExportPDF: vi.fn(),
  isExporting: false,
});

describe('SuperadminAnalyticsReportsCenterMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders heading, KPI cards, filter controls, navigation links, and revenue breakdown table', () => {
    vi.mocked(useSuperadminAnalyticsReportsCenterMain).mockReturnValue(createMockVm());

    render(
      <SuperadminAnalyticsReportsCenterHarness>
        <SuperadminAnalyticsReportsCenterMain />
      </SuperadminAnalyticsReportsCenterHarness>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Reports & Exports' })).toBeInTheDocument();
    expect(screen.getByTestId('superadmin_analytics_reports-superadmin-reports-main-page-ready')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Revenue' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Cancellations' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Health' })).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('renders localized Hindi heading and tab labels', () => {
    vi.mocked(useSuperadminAnalyticsReportsCenterMain).mockReturnValue(createMockVm());

    render(
      <SuperadminAnalyticsReportsCenterHarness locale="hi">
        <SuperadminAnalyticsReportsCenterMain />
      </SuperadminAnalyticsReportsCenterHarness>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'रिपोर्ट और निर्यात' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'राजस्व' })).toHaveAttribute('aria-current', 'page');
  });

  it('renders retry alert on revenue query failure and invokes retry callback', () => {
    const vm = createMockVm();
    vm.revenueQuery = { isPending: false, isError: true, refetch: vi.fn() } as unknown as ReturnType<typeof useSuperadminAnalyticsReportsCenterMain>['revenueQuery'];
    vi.mocked(useSuperadminAnalyticsReportsCenterMain).mockReturnValue(vm);

    render(
      <SuperadminAnalyticsReportsCenterHarness>
        <SuperadminAnalyticsReportsCenterMain />
      </SuperadminAnalyticsReportsCenterHarness>,
    );

    const retryButton = screen.getByRole('button', { name: 'Retry' });
    fireEvent.click(retryButton);
    expect(vm.retryRevenue).toHaveBeenCalledTimes(1);
  });

  it('renders accessible empty state when revenue rows are empty', () => {
    const vm = createMockVm();
    vm.revenueData = [];
    vi.mocked(useSuperadminAnalyticsReportsCenterMain).mockReturnValue(vm);

    render(
      <SuperadminAnalyticsReportsCenterHarness>
        <SuperadminAnalyticsReportsCenterMain />
      </SuperadminAnalyticsReportsCenterHarness>,
    );

    expect(screen.getByText('No report data')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
