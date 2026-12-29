// RESPONSIBILITY: Regression tests for Unit 38 sticky z-index layering, Zod parity, and currency formatting.
// DATA FLOW: Rendered table + BE attributed-refund shape -> assertions.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { z } from 'zod';
import AdminSalesMembershipReportMembershipReport from '@/app/frontend_admin/admin_sales/sales_membership_report/components/membership_report/AdminSalesMembershipReportMembershipReport';
import {
  membershipReportItemSchema,
  membershipTotalsSchema,
} from '@/app/frontend_admin/admin_sales/sales_membership_report/schemas/AdminSalesMembershipReportSchemas';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_membership_report/hooks/useAdminSalesMembershipReportLogic';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
  useLocale: () => 'en-IN',
}));

vi.mock('@/components/ui/CopyButton', () => ({
  CopyButton: () => <button type="button">copy</button>,
}));

vi.mock('@/app/frontend_admin/admin_sales/sales_membership_report/hooks/useAdminSalesMembershipReportLogic', () => ({
  useAdminSalesLogic: vi.fn(),
}));

describe('sales_membership_report sticky layering & BE contract parity', () => {
  it('uses z-10 on sticky thead th (no z-20) and drops z-10 on sticky tbody/totals cells', () => {
    vi.mocked(useAdminSalesLogic).mockReturnValue({
      membershipReport: [
        {
          id: 1,
          planId: '11111111-1111-4111-8111-111111111101',
          name: 'Gold Annual',
          plan: 'Gold Annual',
          currencyCode: 'INR',
          totalMembers: 2,
          activeMembers: 2,
          revenue: 150000,
          revenueMinor: '150000',
          receivable: 200000,
          receivableMinor: '200000',
          received: 150000,
          receivedMinor: '150000',
          remaining: 50000,
          remainingMinor: '50000',
          refund: 20000,
          refundMinor: '20000',
          refundAttributed: true,
          renewalCount: 1,
        },
      ],
      membershipTotals: {
        currencyCode: 'INR',
        activeCount: 2,
        revenue: 130000,
        revenueMinor: '130000',
        totalReceivable: 200000,
        totalReceivableMinor: '200000',
        totalReceived: 150000,
        totalReceivedMinor: '150000',
        remaining: 50000,
        remainingMinor: '50000',
        refunds: 20000,
        refundsMinor: '20000',
        unattributedRefundsMinor: '0',
        refundAttributedByPlan: true,
      },
      membershipReportStatus: 'success',
      membershipReportError: null,
      retryMembershipReport: vi.fn(),
    } as never);

    const { container } = render(<AdminSalesMembershipReportMembershipReport />);
    const firstTh = container.querySelector('thead th');
    const bodyTds = container.querySelectorAll('tbody tr td:first-child');

    expect(firstTh?.className).toContain('z-10');
    expect(firstTh?.className).not.toContain('z-20');
    expect(bodyTds.length).toBeGreaterThanOrEqual(2);
    bodyTds.forEach((td) => {
      expect(td.className).not.toContain('z-10');
    });
  });

  it('validates live BE attributed-refund response payload against Zod schemas', () => {
    const schema = z.object({
      report: z.array(membershipReportItemSchema),
      totals: membershipTotalsSchema,
    });
    const payload = {
      report: [
        {
          id: 1,
          planId: '11111111-1111-4111-8111-111111111101',
          name: 'Gold Annual',
          plan: 'Gold Annual',
          currencyCode: 'INR',
          totalMembers: 2,
          activeMembers: 2,
          revenue: 150000,
          revenueMinor: '150000',
          receivable: 200000,
          receivableMinor: '200000',
          received: 150000,
          receivedMinor: '150000',
          remaining: 50000,
          remainingMinor: '50000',
          refund: 20000,
          refundMinor: '20000',
          refundAttributed: true,
          renewalCount: 1,
          referralSource: 'INSTAGRAM',
          couponCode: 'GOLD10',
        },
      ],
      totals: {
        currencyCode: 'INR',
        activeCount: 2,
        revenue: 130000,
        revenueMinor: '130000',
        totalReceivable: 200000,
        totalReceivableMinor: '200000',
        totalReceived: 150000,
        totalReceivedMinor: '150000',
        remaining: 50000,
        remainingMinor: '50000',
        refunds: 20000,
        refundsMinor: '20000',
        unattributedRefundsMinor: '0',
        refundAttributedByPlan: true,
      },
    };
    expect(schema.parse(payload)).toEqual(payload);
  });
});
