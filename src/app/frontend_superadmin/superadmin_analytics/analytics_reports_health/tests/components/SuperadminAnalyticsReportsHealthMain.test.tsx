import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SuperadminAnalyticsReportsHealthMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/SuperadminAnalyticsReportsHealthMain';
import { useSuperadminAnalyticsReportsHealthPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/hooks/useSuperadminAnalyticsReportsHealthPage';
import { MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/mocks/fixtures/SuperadminAnalyticsReportsHealthMockFixtures';
import SuperadminAnalyticsReportsHealthHarness from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/tests/harness/SuperadminAnalyticsReportsHealthHarness';
import { SuperadminAnalyticsReportsHealthDomainError } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthFeedback';

vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/hooks/useSuperadminAnalyticsReportsHealthPage', () => ({
  useSuperadminAnalyticsReportsHealthPage: vi.fn(),
}));

const createMockVm = () => ({
  data: MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH,
  isPending: false,
  isError: false,
  error: null,
  refetch: vi.fn(),
  datePreset: 'THIS_MONTH' as const,
  dateFrom: '2026-09-01',
  dateTo: '2026-09-30',
  searchQuery: '',
  planFilter: 'ALL',
  setSearch: vi.fn(),
  setPlanFilter: vi.fn(),
  handleDateChange: () => vi.fn(),
  handlePresetChange: vi.fn(),
});

describe('SuperadminAnalyticsReportsHealthMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders heading, back link, URL filter bar, and health breakdown table', () => {
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(createMockVm() as never);

    render(
      <SuperadminAnalyticsReportsHealthHarness>
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Health' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Reports Center' })).toBeInTheDocument();
    expect(screen.getByTestId('analytics_reports_health-search-input')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByText('Iron Paradise').length).toBeGreaterThan(0);
  });

  it('renders loading skeleton while pending', () => {
    const vm = createMockVm();
    vm.isPending = true;
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(vm as never);

    render(
      <SuperadminAnalyticsReportsHealthHarness>
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });

  it('renders layered 4xx/5xx error messages and invokes refetch on Retry click', () => {
    const vm = createMockVm();
    vm.isError = true;
    (vm as { error: unknown }).error = new SuperadminAnalyticsReportsHealthDomainError(
      'Health range too wide',
      StatusCodes.BAD_REQUEST,
    );
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(vm as never);

    render(
      <SuperadminAnalyticsReportsHealthHarness>
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Health range too wide');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(vm.refetch).toHaveBeenCalledTimes(1);
  });

  it('renders empty state when filtered records list is empty', () => {
    const vm = createMockVm();
    vm.data = [];
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(vm as never);

    render(
      <SuperadminAnalyticsReportsHealthHarness>
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );

    expect(screen.getByText('No report data')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
