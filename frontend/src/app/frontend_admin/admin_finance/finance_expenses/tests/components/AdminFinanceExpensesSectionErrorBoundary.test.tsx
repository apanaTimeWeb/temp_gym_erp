// RESPONSIBILITY: Verifies section-level error isolation, safe monitoring logging, and retry recovery for Finance Expenses.
// DATA FLOW: throwing child -> AdminFinanceExpensesSectionErrorBoundary -> localized alert + retry -> recovered child

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminFinanceExpensesSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_expenses/components/shell/AdminFinanceExpensesSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesMonitoring';

vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

function FlakyTable({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Secret expense db password=xyz');
  }
  return <div data-testid="healthy-table">Table Ready</div>;
}

describe('AdminFinanceExpensesSectionErrorBoundary', () => {
  it('isolates crashes, redacts raw error details, logs safely, and recovers on retry', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    let shouldThrow = true;

    const { rerender } = render(
      <AdminFinanceExpensesSectionErrorBoundary sectionId="expenses_table">
        <FlakyTable shouldThrow={shouldThrow} />
      </AdminFinanceExpensesSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText(/password=xyz/i)).not.toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(expect.any(Error), {
      module: 'finance_expenses:expenses_table',
    });

    shouldThrow = false;
    rerender(
      <AdminFinanceExpensesSectionErrorBoundary sectionId="expenses_table">
        <FlakyTable shouldThrow={shouldThrow} />
      </AdminFinanceExpensesSectionErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: /retry section/i }));
    expect(screen.getByTestId('healthy-table')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
