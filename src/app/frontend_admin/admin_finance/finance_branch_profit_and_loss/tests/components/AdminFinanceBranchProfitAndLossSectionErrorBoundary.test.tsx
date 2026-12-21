// RESPONSIBILITY: Verifies section-level error isolation, safe logging, and retry recovery for Branch P&L.
// DATA FLOW: throwing child -> SectionErrorBoundary -> localized alert + retry -> recovered child

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminFinanceBranchProfitAndLossSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/shell/AdminFinanceBranchProfitAndLossSectionErrorBoundary';
import { logger } from '@/lib/logger';

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

function FlakyCharts({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Secret ledger password=xyz');
  }
  return <div data-testid="healthy-charts">Charts Ready</div>;
}

describe('AdminFinanceBranchProfitAndLossSectionErrorBoundary', () => {
  it('isolates section crashes, masks raw error text, logs safely, and recovers on retry', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    let shouldThrow = true;

    const { rerender } = render(
      <AdminFinanceBranchProfitAndLossSectionErrorBoundary sectionId="charts">
        <FlakyCharts shouldThrow={shouldThrow} />
      </AdminFinanceBranchProfitAndLossSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText(/password=xyz/i)).not.toBeInTheDocument();
    expect(logger.error).toHaveBeenCalledWith('Branch P&L section boundary error', {
      module: 'finance_branch_profit_and_loss:charts',
      errorName: 'Error',
    });

    shouldThrow = false;
    rerender(
      <AdminFinanceBranchProfitAndLossSectionErrorBoundary sectionId="charts">
        <FlakyCharts shouldThrow={shouldThrow} />
      </AdminFinanceBranchProfitAndLossSectionErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: /retry section/i }));
    expect(screen.getByTestId('healthy-charts')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
