// RESPONSIBILITY: Verifies section error isolation, sanitized monitoring reporting, and retry recovery for finance_profit_and_loss_report.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AdminFinanceProfitAndLossReportSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/shell/AdminFinanceProfitAndLossReportSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/utils/AdminFinanceProfitAndLossReportMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/utils/AdminFinanceProfitAndLossReportMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('boom');
  return <div>Healthy P&L report section</div>;
}

describe('AdminFinanceProfitAndLossReportSectionErrorBoundary', () => {
  it('captures section errors, reports sanitized context, and retries cleanly', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();
    const { rerender } = render(
      <AdminFinanceProfitAndLossReportSectionErrorBoundary sectionId="pnl-report" onRetry={onRetry}>
        <ThrowingChild shouldThrow />
      </AdminFinanceProfitAndLossReportSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('sectionError.title')).toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ module: 'finance_profit_and_loss_report:pnl-report' }),
    );

    rerender(
      <AdminFinanceProfitAndLossReportSectionErrorBoundary sectionId="pnl-report" onRetry={onRetry}>
        <ThrowingChild shouldThrow={false} />
      </AdminFinanceProfitAndLossReportSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sectionError.retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy P&L report section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
