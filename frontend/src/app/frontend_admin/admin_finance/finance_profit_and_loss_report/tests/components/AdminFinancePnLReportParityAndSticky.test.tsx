// RESPONSIBILITY: Regression tests for Unit 22 live BE-FE parity (branch-refs array/items Zod transform, explicit currency, sticky z-index across thead/tbody/tfoot, CSV major decimals).
// DATA FLOW: Controlled BE-shaped wire payloads -> API/component -> parity & layering assertions.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import AdminFinanceProfitAndLossReportPnL from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/pnl/AdminFinanceProfitAndLossReportPnL';
import { AdminFinanceProfitAndLossReportBranchReferenceApi } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/api/admin_finance_profit_and_loss_report_branch_reference_api';
import { AdminFinanceProfitAndLossReportApi } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/api/admin_finance_profit_and_loss_report_api';

const apiFetchMock = vi.hoisted(() => vi.fn());

vi.mock('@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/utils/AdminFinanceProfitAndLossReportApiResponse', () => ({
  adminFinanceProfitAndLossReportApiFetch: apiFetchMock,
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

vi.mock('@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/hooks/useAdminFinanceProfitAndLossReportLogic', () => ({
  useAdminFinanceProfitAndLossReportLogic: () => ({
    reportData: {
      pnlSummary: [
        {
          gymId: '11111111-1111-4111-8111-111111111101',
          gymName: 'Downtown Main',
          currency: 'USD',
          revenue: 180000,
          revenueMinor: '180000',
          membershipRevenue: 120000,
          storeRevenue: 60000,
          totalExpenses: 90000,
          staffCost: 40000,
          operationalCost: 50000,
          netProfit: 90000,
          profitMargin: 50,
        },
      ],
      kpis: {
        currency: 'USD',
        totalRevenue: 180000,
        totalExpenses: 90000,
        netProfit: 90000,
        totalPayroll: 40000,
      },
    },
    status: 'success',
    retryReport: vi.fn(),
  }),
}));

describe('AdminFinanceProfitAndLossReport live BE parity & sticky z-index', () => {
  it('parses direct BE array branch references via Zod schema transform', async () => {
    apiFetchMock.mockResolvedValueOnce({ success: true, message: 'ok', requestId: 'r1', data: { items: [] } });
    await AdminFinanceProfitAndLossReportBranchReferenceApi.fetchReportBranchReferences();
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
        pnlSummary: [
          {
            gymId: '11111111-1111-4111-8111-111111111101',
            gymName: 'Downtown Main',
            currency: 'INR',
            revenue: 180000,
            membershipRevenue: 120000,
            storeRevenue: 60000,
            staffCost: 40000,
            operationalCost: 50000,
            totalExpenses: 90000,
            netProfit: 90000,
            profitMargin: 50,
          },
        ],
        kpis: { currency: 'INR', totalRevenue: 180000, totalExpenses: 90000, netProfit: 90000, totalPayroll: 40000 },
      },
    });
    const blob = await AdminFinanceProfitAndLossReportApi.exportReport({
      type: 'pnl',
      format: 'csv',
      from: '2026-12-01',
      to: '2026-12-31',
    });
    const csv = await blob.text();
    expect(csv).toContain('GymID,Gym,Currency,TotalRevenue,MembershipRevenue,StoreRevenue,StaffCost,OperationalCost,TotalExpenses,NetProfit,ProfitMarginPct');
    expect(csv).toContain('"INR",1800.00,1200.00,600.00,400.00,500.00,900.00,900.00,50');
  });

  it('renders explicit row/totals currency and keeps sticky table layering capped at z-10', () => {
    const { container } = render(<AdminFinanceProfitAndLossReportPnL />);
    expect(container.textContent).toContain('$1,800.00');
    expect(container.textContent).toContain('$900.00');

    const cornerTh = container.querySelector('thead th:first-child');
    const bodyTd = container.querySelector('tbody td:first-child');
    const footTd = container.querySelector('tfoot td:first-child');
    expect(cornerTh?.className).toContain('z-10');
    expect(cornerTh?.className).not.toContain('z-20');
    expect(bodyTd?.className).not.toContain('z-10');
    expect(footTd?.className).not.toContain('z-10');
  });
});
