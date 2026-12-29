// RESPONSIBILITY: Regression tests for Unit 23 live BE-FE parity (branch-refs array/items Zod transform, explicit currency, sticky z-index across both tables, CSV major decimals).
// DATA FLOW: Controlled BE-shaped wire payloads -> API/component -> parity & layering assertions.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import AdminFinanceRevenueReportRevenue from '@/app/frontend_admin/admin_finance/finance_revenue_report/components/revenue/AdminFinanceRevenueReportRevenue';
import { AdminFinanceRevenueReportBranchReferenceApi } from '@/app/frontend_admin/admin_finance/finance_revenue_report/api/admin_finance_revenue_report_branch_reference_api';
import { AdminFinanceRevenueReportApi } from '@/app/frontend_admin/admin_finance/finance_revenue_report/api/admin_finance_revenue_report_api';

const apiFetchMock = vi.hoisted(() => vi.fn());

vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/utils/AdminFinanceRevenueReportApiResponse', () => ({
  adminFinanceRevenueReportApiFetch: apiFetchMock,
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

vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/hooks/useAdminFinanceRevenueReportLogic', () => ({
  useAdminFinanceRevenueReportLogic: () => ({
    reportData: {
      revenueByGym: [
        {
          gymId: '11111111-1111-4111-8111-111111111101',
          gymName: 'Downtown Main',
          currency: 'USD',
          revenue: 180000,
          expenses: 80000,
          profit: 100000,
          trend: 'up',
          trendPercent: 80,
        },
      ],
      revenueByMethod: [{ method: 'UPI', amount: 120000, count: 2 }],
      revenueByPlan: [{ planName: 'Annual Gold', amount: 150000, count: 1 }],
      monthlyRevenue: [{ month: '2026-12', revenue: 180000, expenses: 80000, profit: 100000 }],
      kpis: {
        currency: 'USD',
        totalRevenue: 180000,
        totalExpenses: 80000,
        netProfit: 100000,
        totalMembers: 10,
        newMembers: 2,
        avgAttendanceRate: 85.5,
        totalPayroll: 30000,
      },
    },
    status: 'success',
    retryReport: vi.fn(),
  }),
}));

describe('AdminFinanceRevenueReport live BE parity & sticky z-index', () => {
  it('parses direct BE array branch references via Zod schema transform', async () => {
    apiFetchMock.mockResolvedValueOnce({ success: true, message: 'ok', requestId: 'r1', data: { items: [] } });
    await AdminFinanceRevenueReportBranchReferenceApi.fetchReportBranchReferences();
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
        revenueByGym: [
          {
            gymId: '11111111-1111-4111-8111-111111111101',
            gymName: 'Downtown Main',
            currency: 'INR',
            revenue: 180000,
            expenses: 80000,
            profit: 100000,
            trend: 'up',
            trendPercent: 80,
          },
        ],
        revenueByMethod: [],
        revenueByPlan: [],
        monthlyRevenue: [],
        kpis: { currency: 'INR', totalRevenue: 180000, totalExpenses: 80000, netProfit: 100000, totalMembers: 10, newMembers: 2, avgAttendanceRate: 85.5, totalPayroll: 30000 },
      },
    });
    const blob = await AdminFinanceRevenueReportApi.exportReport({
      type: 'revenue',
      format: 'csv',
      from: '2026-12-01',
      to: '2026-12-31',
    });
    const csv = await blob.text();
    expect(csv).toContain('GymID,Gym,Currency,Revenue,Expenses,Profit,Trend,TrendPercent');
    expect(csv).toContain('"INR",1800.00,800.00,1000.00,"up",80');
  });

  it('renders explicit currency across all sections and keeps sticky z-index capped at z-10 on both tables', () => {
    const { container } = render(<AdminFinanceRevenueReportRevenue />);
    expect(container.textContent).toContain('$1,800.00');
    expect(container.textContent).toContain('$1,200.00');
    expect(container.textContent).toContain('$1,500.00');
    expect(container.textContent).toContain('$1,000.00');

    const tables = container.querySelectorAll('table');
    expect(tables.length).toBe(2);
    for (const table of tables) {
      const cornerTh = table.querySelector('thead th:first-child');
      const bodyTd = table.querySelector('tbody td:first-child');
      expect(cornerTh?.className).toContain('z-10');
      expect(cornerTh?.className).not.toContain('z-20');
      expect(bodyTd?.className).not.toContain('z-10');
    }
  });
});
