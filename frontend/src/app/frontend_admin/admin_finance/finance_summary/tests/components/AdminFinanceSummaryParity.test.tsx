// RESPONSIBILITY: Regression tests for Unit 27 live BE-FE parity (revenueByMethodBreakdown array union, currency propagation).
// DATA FLOW: Live BE summary payload -> Zod schema & UI components -> parity assertions.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { financeSummarySchema } from '@/app/frontend_admin/admin_finance/finance_summary/schemas/AdminFinanceSummarySchemas';
import AdminFinanceOverviewKPIs from '@/app/frontend_admin/admin_finance/finance_summary/components/kpis/AdminFinanceSummaryKPIs';
import AdminFinanceOverviewRevenueByMethod from '@/app/frontend_admin/admin_finance/finance_summary/components/revenue_by_method/AdminFinanceSummaryRevenueByMethod';
import AdminFinanceOverviewRevenueSummary from '@/app/frontend_admin/admin_finance/finance_summary/components/revenue_summary/AdminFinanceSummaryRevenueSummary';

const mockSummary = {
  currency: 'USD',
  totalRevenue: 180000,
  totalRevenueMinor: '180000',
  monthlyRevenue: 180000,
  monthlyRevenueMinor: '180000',
  pendingAmount: 25000,
  pendingAmountMinor: '25000',
  totalPayments: 6,
  totalExpenses: 80000,
  totalExpensesMinor: '80000',
  netProfit: 100000,
  netProfitMinor: '100000',
  otherMethodsMinor: '15000',
  revenueByMethod: { UPI: 100000, Cash: 50000, Card: 20000, NetBanking: 15000 },
  revenueByMethodBreakdown: [
    { method: 'UPI', amount: 100000, amountMinor: '100000', count: 1 },
    { method: 'CASH', amount: 50000, amountMinor: '50000', count: 1 },
    { method: 'CARD', amount: 20000, amountMinor: '20000', count: 1 },
    { method: 'BANK_TRANSFER', amount: 15000, amountMinor: '15000', count: 1 },
    { method: 'CHEQUE', amount: 10000, amountMinor: '10000', count: 1 },
    { method: 'ONLINE_GATEWAY', amount: 5000, amountMinor: '5000', count: 1 },
  ],
  monthlyData: [{ month: '2026-12', revenue: 180000, revenueMinor: '180000' }],
};

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('range=this_month'),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

vi.mock('@/app/frontend_admin/admin_finance/finance_summary/hooks/useAdminFinanceSummaryLogic', () => ({
  useAdminFinanceLogic: () => ({
    summary: mockSummary,
    summaryStatus: 'success',
    statusFilter: 'All',
    setStatusFilter: vi.fn(),
    loadAll: vi.fn(),
  }),
}));

describe('AdminFinanceSummary live BE parity', () => {
  it('parses BE 6-method array revenueByMethodBreakdown and legacy record shape', () => {
    const parsed = financeSummarySchema.parse(mockSummary);
    expect(parsed.currency).toBe('USD');
    expect(Array.isArray(parsed.revenueByMethodBreakdown)).toBe(true);
    expect(parsed.revenueByMethodBreakdown).toHaveLength(6);

    const legacy = financeSummarySchema.parse({
      ...mockSummary,
      revenueByMethodBreakdown: { UPI: '100000' },
    });
    expect(legacy.revenueByMethodBreakdown).toEqual({ UPI: '100000' });
  });

  it('renders KPIs, RevenueByMethod, and RevenueSummary using authoritative summary.currency', () => {
    const kpiRender = render(<AdminFinanceOverviewKPIs />);
    expect(kpiRender.container.textContent).toContain('$1,800.00');
    expect(kpiRender.container.textContent).not.toContain('₹');

    const methodRender = render(<AdminFinanceOverviewRevenueByMethod />);
    expect(methodRender.container.textContent).toContain('$1,000.00');
    expect(methodRender.container.textContent).not.toContain('₹');

    const revRender = render(<AdminFinanceOverviewRevenueSummary />);
    expect(revRender.container.textContent).toContain('$1,800.00');
    expect(revRender.container.textContent).not.toContain('₹');
  });
});
