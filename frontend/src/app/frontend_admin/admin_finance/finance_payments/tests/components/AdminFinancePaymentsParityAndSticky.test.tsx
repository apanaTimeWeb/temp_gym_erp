// RESPONSIBILITY: Regression test proving FE<->BE parity for finance_payments (FCR-046/047, numeric/string *Minor, nullable strings, enum badges, sticky z-index).
import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import AdminFinanceOverviewPaymentsTable from '@/app/frontend_admin/admin_finance/finance_payments/components/payments_table/AdminFinancePaymentsPaymentsTable';
import { paymentSchema } from '@/app/frontend_admin/admin_finance/finance_payments/schemas/AdminFinancePaymentsSchemas';

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));

const mockHookState = {
  payments: [
    {
      id: '33333333-3333-4333-8333-333333333331',
      memberId: '22222222-2222-4222-8222-222222222221',
      currency: 'INR',
      amount: 590000,
      amountMinor: 590000,
      method: 'BANK_TRANSFER',
      status: 'COMPLETED',
      invoiceNo: 'INV-2026-1001',
      paidAt: '2026-12-20T10:15:00.000Z',
      member: { name: 'Rohit Mehta', email: 'r***@example.com', phone: '••••••3210' },
    },
    {
      id: '33333333-3333-4333-8333-333333333332',
      memberId: '22222222-2222-4222-8222-222222222222',
      currency: undefined,
      amount: 150000,
      method: 'CASH',
      status: 'FAILED',
      invoiceNo: 'INV-2026-1002',
      paidAt: '2026-12-21T10:15:00.000Z',
      member: { name: 'Priya Singh', email: 'p***@example.com', phone: '••••••3211' },
    },
  ],
  totalPayments: 2,
  paymentsStatus: 'success',
  loadAll: vi.fn(),
  currentPage: 1,
  setCurrentPage: vi.fn(),
};

vi.mock('@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsLogic', () => ({
  useAdminFinanceLogic: () => mockHookState,
}));

describe('finance_payments FE/BE parity & sticky z-index', () => {
  it('accepts live BE PaymentResponseDto shape (numeric *Minor, null strings, BANK_TRANSFER)', () => {
    const liveBeRow = {
      id: '33333333-3333-4333-8333-333333333331',
      memberId: null,
      branchId: '11111111-1111-4111-8111-111111111111',
      amount: 590000,
      amountMinor: 590000,
      feeMinor: 5000,
      gstAmount: 90000,
      gstAmountMinor: 90000,
      taxRateBps: 1800,
      taxRate: 18,
      discountApplied: 0,
      discountMinor: 0,
      currency: 'INR',
      method: 'BANK_TRANSFER',
      paymentMode: 'BANK_TRANSFER',
      type: 'PAYMENT',
      status: 'COMPLETED',
      invoiceNo: 'INV-2026-1001',
      invoiceNumber: null,
      receiptNumber: null,
      couponCode: null,
      hsnCode: null,
      notes: null,
      paidAt: null,
      refundReason: null,
      reversalJournalId: null,
    };
    expect(paymentSchema.safeParse(liveBeRow).success).toBe(true);
    expect(paymentSchema.safeParse({ ...liveBeRow, amountMinor: '590000', feeMinor: '5000', gstAmountMinor: '90000', discountMinor: '0' }).success).toBe(true);
  });

  it('maps uppercase BE methods/statuses, formats explicit currency anti-100x, and keeps corner th z-10 / body td without z-10', () => {
    const queryClient = new QueryClient();
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <AdminFinanceOverviewPaymentsTable />
      </QueryClientProvider>,
    );

    const cornerTh = container.querySelector('thead th');
    expect(cornerTh?.className).toContain('z-10');
    expect(cornerTh?.className).not.toContain('z-20');

    const bodyRows = container.querySelectorAll('tbody tr');
    const firstTd = bodyRows[0]?.querySelector('td');
    expect(firstTd?.className).toContain('sticky');
    expect(firstTd?.className).not.toContain('z-10');

    // Note: default sort is paidAt desc, so INV-2026-1002 (Dec 21, CASH, FAILED, undefined currency) renders first
    const methodBadges = screen.getAllByTestId('finance-overview-finance-overview-payments-table-status-badge');
    expect(methodBadges[0]?.textContent).toBe('finance.AdminAuditRepair.cash');
    expect(methodBadges[1]?.textContent).toBe('finance.AdminAuditRepair.netBanking');

    const statusBadges = screen.getAllByTestId('finance-overview-finance-overview-payments-table-status-badge-2');
    expect(statusBadges[0]?.className).toContain('bg-danger-bg');
    expect(statusBadges[1]?.className).toContain('bg-success-bg');

    expect(within(bodyRows[0]!.querySelectorAll('td')[2] as HTMLElement).getByText('—')).toBeTruthy();
    expect(bodyRows[1]?.textContent).toContain('₹5,900.00');
  });
});
