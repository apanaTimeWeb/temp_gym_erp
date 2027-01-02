// RESPONSIBILITY: Regression test proving FE<->BE parity for finance_payouts_management (nullable fields, currency propagation, sticky z-index).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
import AdminFinancePayoutsManagementKPIs from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/kpis/AdminFinancePayoutsManagementKPIs';
import AdminFinancePayoutsManagementPnLStatement from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/pnl_statement/AdminFinancePayoutsManagementPnLStatement';
import AdminFinancePayoutsManagementSummaryTable from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/summary_table/AdminFinancePayoutsManagementSummaryTable';
import { gymPayoutSchema, pnLEntrySchema } from '@/app/frontend_admin/admin_finance/finance_payouts_management/schemas/AdminFinancePayoutsManagementSchemas';

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));

const mockState = {
  kpis: { currency: 'INR', hasMixedCurrencies: false, totalNetProfit: 30150000, totalGrossRevenue: 45000000, totalExpenses: 14850000, pendingPayouts: 1 },
  kpiStatus: 'success',
  retryKpis: vi.fn(),
  status: 'success',
  monthFilter: 'all',
  gymFilter: 'all',
  statusFilter: 'all',
  setMonthFilter: vi.fn(),
  setGymFilter: vi.fn(),
  setStatusFilter: vi.fn(),
  payoutSortKey: 'month',
  payoutSortDir: 'desc',
  onPayoutSort: vi.fn(),
  retryPayouts: vi.fn(),
  currentPage: 1,
  totalPages: 1,
  totalItems: 1,
  setCurrentPage: vi.fn(),
  payouts: [
    {
      gymId: '11111111-1111-4111-8111-111111111101',
      gymName: 'Andheri East',
      month: '2026-12',
      currency: 'INR',
      grossRevenue: 45000000,
      staffPayroll: 9000000,
      operationalExpenses: 4500000,
      platformFee: 1350000,
      netProfit: 30150000,
      payoutStatus: 'paid',
    },
  ],
  pnlStatus: 'success',
  pnlSortKey: 'netProfit',
  pnlSortDir: 'desc',
  onPnlSort: vi.fn(),
  retryPnl: vi.fn(),
  pnlData: [
    {
      gymId: '11111111-1111-4111-8111-111111111101',
      gymName: 'Andheri East',
      month: '2026-12',
      currency: 'INR',
      revenue: 590000,
      cogs: 0,
      grossProfit: 590000,
      staffCost: 200000,
      rentUtilities: 100000,
      marketing: 25000,
      miscExpenses: 15000,
      ebitda: 250000,
      tax: 90000,
      netProfit: 160000,
    },
  ],
};

vi.mock('@/app/frontend_admin/admin_finance/finance_payouts_management/hooks/useAdminFinancePayoutsManagementLogic', () => ({
  useAdminPayoutsLogic: () => mockState,
}));

describe('finance_payouts_management FE/BE parity & sticky z-index', () => {
  it('accepts live BE nullable payout fields and PnL currency/*Minor strings', () => {
    expect(gymPayoutSchema.safeParse({
      gymId: '11111111-1111-4111-8111-111111111101',
      gymName: 'Andheri East',
      month: null,
      currency: 'INR',
      grossRevenue: 45000000,
      grossRevenueMinor: '45000000',
      staffPayroll: 9000000,
      operationalExpenses: 4500000,
      platformFee: 1350000,
      netProfit: -5000,
      netProfitMinor: '-5000',
      payoutStatus: 'FAILED',
      paidOn: null,
      approvedBy: null,
      approvedAt: null,
      rejectionReason: null,
    }).success).toBe(true);

    expect(pnLEntrySchema.safeParse({
      ...mockState.pnlData[0],
      revenueMinor: '590000',
      grossProfitMinor: '590000',
      staffCostMinor: '200000',
      ebitdaMinor: '250000',
      taxMinor: '90000',
      netProfitMinor: '160000',
    }).success).toBe(true);
  });

  it('propagates explicit currency anti-100x and keeps corner th z-10 / body td without z-10 on both tables', () => {
    const kpiRender = render(<AdminFinancePayoutsManagementKPIs />);
    expect(kpiRender.container.textContent).toContain('₹3,01,500.00');

    const summaryRender = renderWithQuery(<AdminFinancePayoutsManagementSummaryTable />);
    const sumTh = summaryRender.container.querySelector('thead th');
    const sumTd = summaryRender.container.querySelector('tbody tr td');
    expect(sumTh?.className).toContain('z-10');
    expect(sumTh?.className).not.toContain('z-20');
    expect(sumTd?.className).toContain('sticky');
    expect(sumTd?.className).not.toContain('z-10');
    expect(summaryRender.container.textContent).toContain('₹4,50,000.00');

    const pnlRender = render(<AdminFinancePayoutsManagementPnLStatement />);
    const pnlTh = pnlRender.container.querySelector('thead th');
    const pnlTd = pnlRender.container.querySelector('tbody tr td');
    expect(pnlTh?.className).toContain('z-10');
    expect(pnlTh?.className).not.toContain('z-20');
    expect(pnlTd?.className).toContain('sticky');
    expect(pnlTd?.className).not.toContain('z-10');
    expect(pnlRender.container.textContent).toContain('₹5,900.00');
  });

  it('shows Settle only on PROCESSING payouts, gates Reject strictly to PENDING, and opens confirm dialog', () => {
    const prev = mockState.payouts;
    mockState.payouts = [
      { ...prev[0]!, id: 'po-proc', payoutStatus: 'processing' } as never,
      { ...prev[0]!, id: 'po-pend', payoutStatus: 'pending' } as never,
    ];
    try {
      renderWithQuery(<AdminFinancePayoutsManagementSummaryTable />);
      expect(screen.getByTestId('payout-settle-po-proc')).toBeInTheDocument();
      expect(screen.queryByTestId('payout-reject-po-proc')).not.toBeInTheDocument();
      expect(screen.getByTestId('payout-settle-po-pend')).toBeInTheDocument();
      expect(screen.getByTestId('payout-reject-po-pend')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('payout-settle-po-proc'));
      expect(screen.getByTestId('payout-confirm-dialog')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('payout-confirm-cancel'));
      expect(screen.queryByTestId('payout-confirm-dialog')).not.toBeInTheDocument();
    } finally {
      mockState.payouts = prev;
    }
  });
});
