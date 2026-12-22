import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SuperadminAnalyticsReportsHealthMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/SuperadminAnalyticsReportsHealthMain';
import { useSuperadminAnalyticsReportsHealthPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/hooks/useSuperadminAnalyticsReportsHealthPage';
import hiMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/locales/analytics_reports_health_hi.json';
import { MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/mocks/fixtures/SuperadminAnalyticsReportsHealthMockFixtures';
import SuperadminAnalyticsReportsHealthHarness from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/tests/harness/SuperadminAnalyticsReportsHealthHarness';
import { SuperadminAnalyticsReportsHealthDomainError } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthFeedback';

vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/hooks/useSuperadminAnalyticsReportsHealthPage', () => ({
  useSuperadminAnalyticsReportsHealthPage: vi.fn(),
}));

type HealthPageVm = ReturnType<typeof useSuperadminAnalyticsReportsHealthPage>;

const createMockVm = (overrides: Partial<HealthPageVm> = {}): HealthPageVm => ({
  data: MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH,
  isPending: false,
  isError: false,
  error: null,
  refetch: vi.fn() as HealthPageVm['refetch'],
  datePreset: 'THIS_MONTH',
  dateFrom: '2026-09-01',
  dateTo: '2026-09-30',
  searchQuery: '',
  planFilter: 'ALL',
  setSearch: vi.fn(),
  setPlanFilter: vi.fn(),
  handleDateChange: () => vi.fn(),
  handlePresetChange: vi.fn(),
  ...overrides,
});

describe('SuperadminAnalyticsReportsHealthMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders heading, back link, URL filter bar, and health breakdown table', () => {
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(createMockVm());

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
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(
      createMockVm({ isPending: true }),
    );

    render(
      <SuperadminAnalyticsReportsHealthHarness>
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });

  it('renders safe 4xx domain errors, masks SQL/5xx messages, and invokes refetch on Retry click', () => {
    const refetch = vi.fn() as HealthPageVm['refetch'];
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(
      createMockVm({
        isError: true,
        refetch,
        error: new SuperadminAnalyticsReportsHealthDomainError(
          'Health range too wide',
          StatusCodes.BAD_REQUEST,
        ),
      }),
    );

    const { rerender } = render(
      <SuperadminAnalyticsReportsHealthHarness>
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Health range too wide');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);

    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(
      createMockVm({
        isError: true,
        error: new SuperadminAnalyticsReportsHealthDomainError(
          'SELECT * FROM health_scores failed in prisma',
          StatusCodes.BAD_REQUEST,
        ),
      }),
    );
    rerender(
      <SuperadminAnalyticsReportsHealthHarness>
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Reports could not be loaded.');
  });

  it('renders empty state when filtered records list is empty', () => {
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(createMockVm({ data: [] }));

    render(
      <SuperadminAnalyticsReportsHealthHarness>
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );

    expect(screen.getByText('No report data')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('renders localized Hindi headings and typographic ellipsis in exporting_6cf5a1d2', () => {
    expect(hiMessages.superadmin_analytics_reports.ui.exporting_6cf5a1d2).toBe('निर्यात हो रहा है…');
    vi.mocked(useSuperadminAnalyticsReportsHealthPage).mockReturnValue(createMockVm());

    render(
      <SuperadminAnalyticsReportsHealthHarness locale="hi">
        <SuperadminAnalyticsReportsHealthMain />
      </SuperadminAnalyticsReportsHealthHarness>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'स्वास्थ्य' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'रिपोर्ट केंद्र' })).toBeInTheDocument();
  });
});
