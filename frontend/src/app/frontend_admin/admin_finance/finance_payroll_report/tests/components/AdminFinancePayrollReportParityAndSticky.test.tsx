// RESPONSIBILITY: Regression tests for Unit 20 live BE-FE parity (branch-refs array/items Zod transform, explicit currency, sticky z-index, CSV major decimals).
// DATA FLOW: Controlled BE-shaped wire payloads -> API/component -> parity & layering assertions.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import AdminFinancePayrollReportPayroll from '@/app/frontend_admin/admin_finance/finance_payroll_report/components/payroll/AdminFinancePayrollReportPayroll';
import { AdminFinancePayrollReportBranchReferenceApi } from '@/app/frontend_admin/admin_finance/finance_payroll_report/api/admin_finance_payroll_report_branch_reference_api';
import { AdminFinancePayrollReportApi } from '@/app/frontend_admin/admin_finance/finance_payroll_report/api/admin_finance_payroll_report_api';

const apiFetchMock = vi.hoisted(() => vi.fn());

vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_report/utils/AdminFinancePayrollReportApiResponse', () => ({
  adminFinancePayrollReportApiFetch: apiFetchMock,
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'en-US',
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

vi.mock('@/components/ui/CopyButton', () => ({
  CopyButton: () => null,
}));

vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_report/hooks/useAdminFinancePayrollReportLogic', () => ({
  useAdminFinancePayrollReportLogic: () => ({
    reportData: {
      payrollSummary: [
        {
          gymId: '11111111-1111-4111-8111-111111111101',
          gymName: 'Downtown Main',
          currency: 'USD',
          totalStaff: 5,
          totalPayroll: 250000,
          totalPayrollMinor: '250000',
          paid: 200000,
          paidMinor: '200000',
          pending: 50000,
          pendingMinor: '50000',
          advances: 30000,
          advancesMinor: '30000',
        },
      ],
    },
    status: 'success',
    retryReport: vi.fn(),
  }),
}));

describe('AdminFinancePayrollReport live BE parity & sticky z-index', () => {
  it('parses direct BE array branch references via Zod schema transform', async () => {
    apiFetchMock.mockResolvedValueOnce({ success: true, message: 'ok', requestId: 'r1', data: { items: [] } });
    await AdminFinancePayrollReportBranchReferenceApi.fetchReportBranchReferences();
    const schema = apiFetchMock.mock.calls[0]?.[1]?.dataSchema;
    const fromArray = schema.parse([{ id: '11111111-1111-4111-8111-111111111101', name: 'Andheri East', code: 'AE' }]);
    expect(fromArray).toEqual({ items: [{ id: '11111111-1111-4111-8111-111111111101', name: 'Andheri East', code: 'AE' }] });
    const fromObj = schema.parse({ items: [{ id: '11111111-1111-4111-8111-111111111101', name: 'Andheri East' }] });
    expect(fromObj).toEqual({ items: [{ id: '11111111-1111-4111-8111-111111111101', name: 'Andheri East' }] });
  });

  it('exports CSV with Currency column and major decimal amounts', async () => {
    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: 'r2',
      data: {
        payrollSummary: [
          {
            gymId: '11111111-1111-4111-8111-111111111101',
            gymName: 'Downtown Main',
            currency: 'INR',
            totalStaff: 5,
            totalPayroll: 250000,
            paid: 200000,
            pending: 50000,
            advances: 30000,
          },
        ],
      },
    });
    const blob = await AdminFinancePayrollReportApi.exportReport({
      type: 'payroll',
      format: 'csv',
      from: '2026-12-01',
      to: '2026-12-31',
    });
    const csv = await blob.text();
    expect(csv).toContain('GymID,Gym,Currency,StaffCount,TotalPayroll,Paid,Pending,Advances');
    expect(csv).toContain('"INR",5,2500.00,2000.00,500.00,300.00');
  });

  it('renders explicit row & summary currency and keeps sticky table layering capped at z-10', () => {
    const { container } = render(<AdminFinancePayrollReportPayroll />);
    expect(container.textContent).toContain('$2,500.00');
    expect(container.textContent).toContain('$2,000.00');
    expect(container.textContent).toContain('$500.00');
    expect(container.textContent).toContain('$300.00');

    const cornerTh = container.querySelector('thead th:first-child');
    const bodyTd = container.querySelector('tbody td:first-child');
    expect(cornerTh?.className).toContain('z-10');
    expect(cornerTh?.className).not.toContain('z-20');
    expect(bodyTd?.className).not.toContain('z-10');
  });
});
