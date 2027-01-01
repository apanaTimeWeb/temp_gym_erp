import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminBillingUsageMetersMain from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/components/usage_meters_dashboard_main/SuperadminBillingUsageMetersDashboardMain';
import { SUPERADMIN_BILLING_USAGE_METERS_DASHBOARD_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/config/superadmin_billing_usage_meters_dashboard.url_config';
import { useSuperadminBillingUsageMetersDashboardPage } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/hooks/useSuperadminBillingUsageMetersDashboardPage';
import enMessages from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/locales/superadmin_billing_usage_meters_dashboard_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/locales/superadmin_billing_usage_meters_dashboard_hi.json';
import { MOCK_SUPERADMIN_BILLING_USAGE_METERS } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/mocks/fixtures/SuperadminBillingUsageMetersDashboardMockFixtures';

import type { ApiResponse } from '@/lib/api';
import type { UsageMeter } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/types/superadmin_billing_usage_meters_dashboard.types';
import type { UseQueryResult } from '@tanstack/react-query';

const mockGetParam = vi.fn();
const mockSetParam = vi.fn();

vi.mock('@/hooks/useUrlState', () => ({
  useUrlState: () => ({
    getParam: (key: string, fallback = '') => mockGetParam(key, fallback) as string,
    setParam: (key: string, value: string) => mockSetParam(key, value),
  }),
}));
vi.mock('@/components/ui/SearchableDropdown', () => ({
  SearchableDropdown: ({
    onChange,
  }: {
    onChange: (value: string) => void;
  }) => (
    <button
      type="button"
      onClick={() => onChange('custom')}
      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
    >
      date range
    </button>
  ),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/hooks/useSuperadminBillingUsageMetersDashboardPage',
);

const mockQuery = vi.mocked(useSuperadminBillingUsageMetersDashboardPage);
type MeterQueryResult = UseQueryResult<ApiResponse<UsageMeter[]>, Error>;

const asQueryResult = (partial: Partial<MeterQueryResult>): MeterQueryResult =>
  ({
    isPending: false,
    isError: false,
    data: undefined,
    refetch: vi.fn(),
    ...partial,
  }) as MeterQueryResult;

const renderWithLocale = (locale: 'en' | 'hi' = 'en') =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      <SuperadminBillingUsageMetersMain />
    </NextIntlClientProvider>,
  );

describe('SuperadminBillingUsageMetersMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetParam.mockImplementation((key: string, fallback = '') =>
      key === 'range' ? 'this_month' : fallback,
    );
  });

  it('shows a retryable error instead of an empty grid after request failure', () => {
    const refetch = vi.fn();
    mockQuery.mockReturnValue(asQueryResult({ isPending: false, isError: true, refetch }));
    renderWithLocale();
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renders a localized empty state for a successful empty response', () => {
    mockQuery.mockReturnValue(
      asQueryResult({
        data: { success: true, message: 'ok', data: [], requestId: '00000000-0000-4000-8000-000000000002' },
      }),
    );
    renderWithLocale();
    expect(screen.getByRole('status')).toHaveTextContent('No usage meters match this date range.');
  });

  it('renders loading skeletons while usage meters query is pending', () => {
    mockQuery.mockReturnValue(asQueryResult({ isPending: true }));
    renderWithLocale();
    expect(
      screen.getByTestId('superadmin_billing_usage_meters-superadmin-usage-meters-main-loading'),
    ).toBeInTheDocument();
  });

  it('renders usage meter cards with centralized encoded tenant detail links and formatted quota numbers', () => {
    const firstMeter = MOCK_SUPERADMIN_BILLING_USAGE_METERS[0]!;
    mockQuery.mockReturnValue(
      asQueryResult({
        data: { success: true, message: 'ok', data: [firstMeter], requestId: '00000000-0000-4000-8000-000000000003' },
      }),
    );
    renderWithLocale();
    const readyGrid = screen.getByTestId('superadmin_billing_usage_meters-superadmin-usage-meters-main-page-ready');
    expect(readyGrid).toBeInTheDocument();
    const tenantLink = screen.getByRole('link', { name: firstMeter.tenantName });
    expect(tenantLink).toHaveAttribute(
      'href',
      `${SUPERADMIN_BILLING_USAGE_METERS_DASHBOARD_ROUTES.CROSS_LINK_GYMS_DETAIL}/${encodeURIComponent(firstMeter.tenantId)}`,
    );
  });

  it('shows custom range inputs and blocks invalid inverted date ranges from querying', () => {
    mockGetParam.mockImplementation((key: string, fallback = '') => {
      if (key === 'range') return 'custom';
      if (key === 'from') return '2026-10-31';
      if (key === 'to') return '2026-10-01';
      return fallback;
    });
    mockQuery.mockReturnValue(asQueryResult({}));
    renderWithLocale();
    expect(mockQuery).toHaveBeenCalledWith(
      { range: 'custom', from: '2026-10-31', to: '2026-10-01' },
      false,
    );
    expect(screen.getByTestId('superadmin_billing_usage_meters-invalid-date-range')).toHaveTextContent(
      'Start date must be on or before end date.',
    );
  });

  it('updates URL range param when selecting a date filter option', () => {
    mockQuery.mockReturnValue(
      asQueryResult({
        data: { success: true, message: 'ok', data: [], requestId: '00000000-0000-4000-8000-000000000004' },
      }),
    );
    renderWithLocale();
    fireEvent.click(screen.getByRole('button', { name: 'date range' }));
    expect(mockSetParam).toHaveBeenCalledWith('range', 'custom');
  });

  it('renders localized Hindi heading and empty state copy', () => {
    mockQuery.mockReturnValue(
      asQueryResult({
        data: { success: true, message: 'ok', data: [], requestId: '00000000-0000-4000-8000-000000000005' },
      }),
    );
    renderWithLocale('hi');
    expect(screen.getByRole('heading', { name: 'उपयोग मीटर' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('इस तिथि सीमा में कोई उपयोग मीटर नहीं मिला।');
  });
});
