// RESPONSIBILITY: Verifies section error isolation, sanitized monitoring reporting, and retry recovery for finance_payroll_management.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AdminFinancePayrollManagementSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/shell/AdminFinancePayrollManagementSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('boom');
  return <div>Healthy payroll section</div>;
}

describe('AdminFinancePayrollManagementSectionErrorBoundary', () => {
  it('captures section errors, reports sanitized context, and retries cleanly', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();
    const { rerender } = render(
      <AdminFinancePayrollManagementSectionErrorBoundary sectionId="payroll-table" onRetry={onRetry}>
        <ThrowingChild shouldThrow />
      </AdminFinancePayrollManagementSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('sectionError.title')).toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ module: 'finance_payroll_management:payroll-table' }),
    );

    rerender(
      <AdminFinancePayrollManagementSectionErrorBoundary sectionId="payroll-table" onRetry={onRetry}>
        <ThrowingChild shouldThrow={false} />
      </AdminFinancePayrollManagementSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sectionError.retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy payroll section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
