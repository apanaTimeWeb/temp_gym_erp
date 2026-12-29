// RESPONSIBILITY: Regression tests for Unit 41 multi-currency rendering (no hardcoded INR) and BE masked shape parity.
// DATA FLOW: Rendered pending-payment row (USD) + BE masked payload -> assertions.

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AdminSalesPendingPaymentsPendingPayments from '@/app/frontend_admin/admin_sales/sales_pending_payments/components/pending_payments/AdminSalesPendingPaymentsPendingPayments';
import { pendingPaymentMemberSchema } from '@/app/frontend_admin/admin_sales/sales_pending_payments/schemas/AdminSalesPendingPaymentsSchemas';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_pending_payments/hooks/useAdminSalesPendingPaymentsLogic';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
  useLocale: () => 'en-US',
}));

vi.mock('@/app/frontend_admin/admin_sales/sales_pending_payments/hooks/useAdminSalesPendingPaymentsLogic', () => ({
  useAdminSalesLogic: vi.fn(),
}));

describe('sales_pending_payments multi-currency & BE parity', () => {
  it('formats p.currencyCode (USD -> $50.00) instead of hardcoded INR and disables WhatsApp on masked phone', () => {
    vi.mocked(useAdminSalesLogic).mockReturnValue({
      isCustomRangeBlocked: false,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      search: '',
      setSearch: vi.fn(),
      currentPage: 1,
      setCurrentPage: vi.fn(),
      pendingPayments: [
        {
          id: '11111111-1111-4111-8111-111111111101',
          memberId: '11111111-1111-4111-8111-111111111102',
          name: 'Ravi Verma',
          email: 'r***@test.local',
          phone: '••••••3210',
          gender: 'MALE',
          branch: 'Alpha Main',
          planId: '11111111-1111-4111-8111-111111111103',
          plan: 'Gold Annual',
          billingCycle: 'ANNUAL',
          status: 'OVERDUE',
          joinDate: '2026-01-01',
          expiryDate: '2026-12-01',
          currencyCode: 'USD',
          paidAmount: 15000,
          paidAmountMinor: '15000',
          pendingAmount: 5000,
          pendingAmountMinor: '5000',
          daysOverdue: 14,
          createdAt: '2026-01-01T06:00:00.000Z',
        },
      ],
      pendingTotal: 1,
      pendingPaymentsStatus: 'success',
      pendingPaymentsError: '',
      retryPendingPayments: vi.fn(),
    });

    render(<AdminSalesPendingPaymentsPendingPayments />);
    expect(screen.getByText('$50.00')).toBeInTheDocument();
    expect(screen.getByTestId('admin_sales-admin_sales-pending-payments-click-map61-0-2')).toBeDisabled();
  });

  it('validates live BE masked pending-payment payload against Zod schema', () => {
    const sample = {
      id: '11111111-1111-4111-8111-111111111101',
      memberId: '11111111-1111-4111-8111-111111111102',
      name: 'Ravi Verma',
      email: 'r***@test.local',
      phone: '••••••3210',
      gender: 'MALE',
      branch: 'Alpha Main',
      planId: '11111111-1111-4111-8111-111111111103',
      plan: 'Gold Annual',
      billingCycle: 'ANNUAL',
      status: 'OVERDUE',
      joinDate: '2026-01-01',
      expiryDate: '2026-12-01',
      currencyCode: 'INR',
      paidAmount: 150000,
      paidAmountMinor: '150000',
      pendingAmount: 180000,
      pendingAmountMinor: '180000',
      daysOverdue: 14,
      createdAt: '2026-01-01T06:00:00.000Z',
    };
    expect(pendingPaymentMemberSchema.parse(sample)).toEqual(sample);
  });
});
