// RESPONSIBILITY: Verifies section error isolation, sanitized monitoring reporting, and retry recovery for finance_payroll_report.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AdminFinancePayrollReportSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_payroll_report/components/shell/AdminFinancePayrollReportSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_payroll_report/utils/AdminFinancePayrollReportMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_report/utils/AdminFinancePayrollReportMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('boom');
  return <div>Healthy report section</div>;
}

describe('AdminFinancePayrollReportSectionErrorBoundary', () => {
  it('captures section errors, reports sanitized context, and retries cleanly', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();
    const { rerender } = render(
      <AdminFinancePayrollReportSectionErrorBoundary sectionId="payroll-report" onRetry={onRetry}>
        <ThrowingChild shouldThrow />
      </AdminFinancePayrollReportSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('sectionError.title')).toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ module: 'finance_payroll_report:payroll-report' }),
    );

    rerender(
      <AdminFinancePayrollReportSectionErrorBoundary sectionId="payroll-report" onRetry={onRetry}>
        <ThrowingChild shouldThrow={false} />
      </AdminFinancePayrollReportSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sectionError.retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy report section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
