// RESPONSIBILITY: Regression test proving ISSUE-038 / FCR-118 currency propagation (anti-100x) and sticky table z-index hygiene.
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import AdminFinanceBranchProfitAndLossKPIs from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/kpis/AdminFinanceBranchProfitAndLossKPIs';
import AdminFinanceBranchProfitAndLossTable from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/table/AdminFinanceBranchProfitAndLossTable';
import { MOCK_ADMIN_BRANCH_PNL } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/mocks/fixtures/AdminFinanceBranchProfitAndLossMockFixtures';

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));

describe('Branch P&L currency propagation (ISSUE-038 / FCR-118) & sticky z-index', () => {
  it('formats KPI aggregates using explicit currency (anti-100x) and returns dash when absent', () => {
    const { rerender, container } = render(
      <AdminFinanceBranchProfitAndLossKPIs
        aggregates={{
          totalRevenue: 2000000,
          totalExpenses: 1550000,
          totalNetProfit: 450000,
          overallMarginPct: 22.5,
          profitableBranches: 1,
          lossMakingBranches: 1,
          currency: 'INR',
        }}
        statusFilter="ALL"
        onStatusFilterChange={() => {}}
      />,
    );
    expect(container.textContent).toContain('₹20,000.00');
    expect(container.textContent).toContain('₹15,500.00');
    expect(container.textContent).toContain('₹4,500.00');

    rerender(
      <AdminFinanceBranchProfitAndLossKPIs
        aggregates={{
          totalRevenue: 2000000,
          totalExpenses: 1550000,
          totalNetProfit: 450000,
          overallMarginPct: 22.5,
          profitableBranches: 1,
          lossMakingBranches: 1,
          currency: undefined,
        }}
        statusFilter="ALL"
        onStatusFilterChange={() => {}}
      />,
    );
    expect(container.textContent).not.toContain('₹20,000.00');
    expect(container.textContent).toContain('—');
  });

  it('formats row, footer, and expanded breakdown currency anti-100x and keeps corner th z-10 / body td without z-10', () => {
    const { container } = render(
      <AdminFinanceBranchProfitAndLossTable
        data={MOCK_ADMIN_BRANCH_PNL}
        sortKey="netProfit"
        sortDir="desc"
        onSort={() => {}}
        expandedBranchId={MOCK_ADMIN_BRANCH_PNL[0]!.branchId}
        onToggleExpand={() => {}}
        statusFilter="ALL"
        onResetFilter={() => {}}
      />,
    );

    const cornerTh = screen.getByTestId('admin_finance-admin_finance-pnl-table-header-map50-0');
    expect(cornerTh.className).toContain('z-10');
    expect(cornerTh.className).not.toContain('z-20');

    const firstRow = screen.getByTestId('admin_finance-admin_finance-pnl-table-row-map77-0');
    const firstTd = within(firstRow).getAllByRole('cell')[0]!;
    expect(firstTd.className).toContain('sticky');
    expect(firstTd.className).not.toContain('z-10');

    // Row + breakdown anti-100x values (1200000 paise -> ₹12,000.00, footer sum -> ₹20,000.00)
    expect(container.textContent).toContain('₹12,000.00');
    expect(container.textContent).toContain('₹9,000.00'); // memberships breakdown
    expect(container.textContent).toContain('₹20,000.00'); // footer total revenue
    expect(container.textContent).toContain('₹15,500.00'); // footer total expenses
    expect(container.textContent).toContain('₹4,500.00');  // footer net profit
  });

  it('does not sum mixed currencies in table footer', () => {
    const mixed = [
      { ...MOCK_ADMIN_BRANCH_PNL[0]!, currency: 'INR' },
      { ...MOCK_ADMIN_BRANCH_PNL[1]!, currency: 'USD' },
    ];
    const { container } = render(
      <AdminFinanceBranchProfitAndLossTable
        data={mixed}
        sortKey="netProfit"
        sortDir="desc"
        onSort={() => {}}
        expandedBranchId={null}
        onToggleExpand={() => {}}
        statusFilter="ALL"
        onResetFilter={() => {}}
      />,
    );
    const tfoot = container.querySelector('tfoot');
    expect(tfoot?.textContent).toContain('—');
    expect(tfoot?.textContent).not.toContain('₹20,000.00');
    expect(tfoot?.textContent).not.toContain('$20,000.00');
  });
});
