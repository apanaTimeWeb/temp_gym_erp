// RESPONSIBILITY: Regression tests for Unit 40 chart tooltip currency formatting (no undefined->'—') and BE Zod parity.
// DATA FLOW: Captured ApexCharts tooltip formatters + live BE overview/referral shapes -> assertions.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import AdminSalesOverviewOverview from '@/app/frontend_admin/admin_sales/sales_overview/components/overview/AdminSalesOverviewOverview';
import {
  overviewDataPointSchema,
  referralDataPointSchema,
} from '@/app/frontend_admin/admin_sales/sales_overview/schemas/AdminSalesOverviewSchemas';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_overview/hooks/useAdminSalesOverviewLogic';

const capturedCharts: Array<{ type: string; series: number[] | Array<{ data: number[] }>; options: { tooltip: { y: { formatter: (val: number, opts?: { dataPointIndex?: number }) => string } } } }> = [];

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en-US',
}));

vi.mock('next/dynamic', () => ({
  default: () => function MockApexChart(props: { type: string; series: number[] | Array<{ data: number[] }>; options: { tooltip: { y: { formatter: (val: number, opts?: { dataPointIndex?: number }) => string } } } }) {
    capturedCharts.push(props);
    return <div data-testid={`mock-chart-${props.type}`} />;
  },
}));

vi.mock('@/app/frontend_admin/admin_sales/sales_overview/hooks/useAdminSalesOverviewLogic', () => ({
  useAdminSalesLogic: vi.fn(),
}));

describe('sales_overview tooltip currency formatting & BE parity', () => {
  it('formats real item currency (never undefined/em-dash) in both bar and donut chart tooltips', () => {
    capturedCharts.length = 0;
    vi.mocked(useAdminSalesLogic).mockReturnValue({
      overviewData: [
        { date: '2026-10-01', revenue: 45000, newMembers: 3, revenueMinor: '45000', currency: 'USD' },
      ],
      referralData: [
        { source: 'Instagram Ads', sourceCode: 'INSTAGRAM', revenue: 12000, revenueMinor: '12000', currency: 'USD', transactionCount: 2 },
      ],
      overviewStatus: 'success',
      overviewError: '',
      retryOverview: vi.fn(),
      isCustomRangeBlocked: false,
      referralStatus: 'success',
      referralError: '',
      retryReferrals: vi.fn(),
    } as never);

    render(<AdminSalesOverviewOverview />);
    const barChart = capturedCharts.find((c) => c.type === 'bar');
    const donutChart = capturedCharts.find((c) => c.type === 'donut');

    expect(barChart?.series).toEqual([{ name: 'sales.admin_sales_overview.series_revenue', data: [450] }]);
    expect(donutChart?.series).toEqual([120]);
    expect(barChart?.options.tooltip.y.formatter(450, { dataPointIndex: 0 })).toBe('$450.00');
    expect(donutChart?.options.tooltip.y.formatter(120, { dataPointIndex: 0 })).toBe('$120.00');
  });

  it('validates live BE overview and referral-source data points against Zod schemas', () => {
    const ov = { date: '2026-10-01', revenue: 450000, revenueMinor: '450000', currency: 'INR', hasMixedCurrencies: false, newMembers: 3 };
    const ref = { source: 'Instagram Ads', sourceCode: 'INSTAGRAM', revenue: 450000, revenueMinor: '450000', currency: 'INR', transactionCount: 2 };
    expect(overviewDataPointSchema.parse(ov)).toEqual(ov);
    expect(referralDataPointSchema.parse(ref)).toEqual(ref);
  });
});
