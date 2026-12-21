// RESPONSIBILITY: Verifies section error isolation, sanitized monitoring reporting, and retry recovery for finance_revenue_report.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AdminFinanceRevenueReportSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_revenue_report/components/shell/AdminFinanceRevenueReportSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_revenue_report/utils/AdminFinanceRevenueReportMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/utils/AdminFinanceRevenueReportMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('boom');
  return <div>Healthy revenue report section</div>;
}

describe('AdminFinanceRevenueReportSectionErrorBoundary', () => {
  it('captures section errors, reports sanitized context, and retries cleanly', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();
    const { rerender } = render(
      <AdminFinanceRevenueReportSectionErrorBoundary sectionId="revenue-report" onRetry={onRetry}>
        <ThrowingChild shouldThrow />
      </AdminFinanceRevenueReportSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('sectionError.title')).toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ module: 'finance_revenue_report:revenue-report' }),
    );

    rerender(
      <AdminFinanceRevenueReportSectionErrorBoundary sectionId="revenue-report" onRetry={onRetry}>
        <ThrowingChild shouldThrow={false} />
      </AdminFinanceRevenueReportSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sectionError.retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy revenue report section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
