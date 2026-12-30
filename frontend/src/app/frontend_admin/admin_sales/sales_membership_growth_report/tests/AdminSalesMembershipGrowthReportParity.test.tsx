// RESPONSIBILITY: Regression tests for Unit 37 sticky z-index layering, Zod parity, and CSV formula escaping.
// DATA FLOW: Component render & API schema/export checks against live BE sales-membership-growth-report contract.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import AdminSalesMembershipGrowthReportMembership from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/components/membership/AdminSalesMembershipGrowthReportMembership';
import {
  AdminSalesMembershipGrowthReportApi,
  AdminSalesMembershipGrowthReportBinaryExportContractError,
} from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/api/admin_sales_membership_growth_report_api';
import { reportMembershipDataSchema } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/schemas/AdminSalesMembershipGrowthReportSchemas';
import { useAdminSalesMembershipGrowthReportLogic } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/hooks/useAdminSalesMembershipGrowthReportLogic';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
  useLocale: () => 'en',
}));

vi.mock('@/components/ui/CopyButton', () => ({
  CopyButton: () => <button type="button">copy</button>,
}));

vi.mock('@/app/frontend_admin/admin_sales/sales_membership_growth_report/hooks/useAdminSalesMembershipGrowthReportLogic', () => ({
  useAdminSalesMembershipGrowthReportLogic: vi.fn(),
}));

describe('sales_membership_growth_report sticky layering, parity & CSV safety', () => {
  it('uses z-10 on sticky thead th (no z-20) and drops z-10 on sticky tbody/tfoot cells', () => {
    vi.mocked(useAdminSalesMembershipGrowthReportLogic).mockReturnValue({
      reportData: {
        membershipGrowth: [
          {
            gymId: '11111111-1111-4111-8111-111111111101',
            gymName: 'Downtown Main',
            newMembers: 2,
            renewals: 1,
            exits: 5,
            netGrowth: -3,
            activeMembers: 10,
          },
        ],
      },
      status: 'success',
      queryError: null,
      retryReport: vi.fn(),
      isDateRangeValid: true,
      dateRange: 'this_month',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      exportStatus: 'idle',
      handleExport: vi.fn(),
    });

    const { container } = render(<AdminSalesMembershipGrowthReportMembership />);
    const firstTh = container.querySelector('thead th');
    const firstBodyTd = container.querySelector('tbody td');
    const firstFootTd = container.querySelector('tfoot td');

    expect(firstTh?.className).toContain('z-10');
    expect(firstTh?.className).not.toContain('z-20');
    expect(firstBodyTd?.className).not.toContain('z-10');
    expect(firstFootTd?.className).not.toContain('z-10');
  });

  it('accepts negative netGrowth and rejects negative newMembers in Zod schema', () => {
    const valid = {
      membershipGrowth: [
        {
          gymId: '11111111-1111-4111-8111-111111111101',
          gymName: 'Branch A',
          newMembers: 2,
          renewals: 1,
          exits: 5,
          netGrowth: -3,
          activeMembers: 10,
        },
      ],
    };
    expect(reportMembershipDataSchema.parse(valid)).toEqual(valid);

    const invalid = {
      membershipGrowth: [{ ...valid.membershipGrowth[0], newMembers: -1 }],
    };
    expect(reportMembershipDataSchema.safeParse(invalid).success).toBe(false);
  });

  it('neutralizes formula injection characters when exporting CSV', async () => {
    vi.spyOn(AdminSalesMembershipGrowthReportApi, 'fetchMembershipReport').mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: 'req-csv-1',
      data: {
        membershipGrowth: [
          {
            gymId: '11111111-1111-4111-8111-111111111101',
            gymName: '=SUM(A1:A2)',
            newMembers: 1,
            renewals: 0,
            exits: 0,
            netGrowth: 1,
            activeMembers: 1,
          },
        ],
      },
    });

    const blob = await AdminSalesMembershipGrowthReportApi.exportReport({
      type: 'membership',
      format: 'csv',
      from: '2026-12-01',
      to: '2026-12-31',
    });
    const text = await blob.text();
    expect(text).toContain('"\'=SUM(A1:A2)"');
  });

  it('blocks pdf export instead of emitting csv bytes under a .pdf extension (BUG-0096)', async () => {
    await expect(
      AdminSalesMembershipGrowthReportApi.exportReport({
        type: 'membership',
        format: 'pdf',
        from: '2026-12-01',
        to: '2026-12-31',
      }),
    ).rejects.toBeInstanceOf(AdminSalesMembershipGrowthReportBinaryExportContractError);
  });

  it('renders 0 instead of -0 when branch exits are zero (BUG-0097)', () => {
    vi.mocked(useAdminSalesMembershipGrowthReportLogic).mockReturnValue({
      reportData: {
        membershipGrowth: [
          {
            gymId: '11111111-1111-4111-8111-111111111102',
            gymName: 'Zero Exit Branch',
            newMembers: 2,
            renewals: 0,
            exits: 0,
            netGrowth: 2,
            activeMembers: 2,
          },
        ],
      },
      status: 'success',
      queryError: null,
      retryReport: vi.fn(),
      isDateRangeValid: true,
      dateRange: 'this_month',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      exportStatus: 'idle',
      handleExport: vi.fn(),
    });

    const { container } = render(<AdminSalesMembershipGrowthReportMembership />);
    expect(container.textContent).not.toContain('-0');
  });
});
