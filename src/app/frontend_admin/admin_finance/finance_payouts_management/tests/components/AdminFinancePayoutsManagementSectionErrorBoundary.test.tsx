// RESPONSIBILITY: Verifies section error isolation, sanitized monitoring reporting, and retry recovery for finance_payouts_management.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AdminFinancePayoutsManagementSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/shell/AdminFinancePayoutsManagementSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_payouts_management/utils/AdminFinancePayoutsManagementMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payouts_management/utils/AdminFinancePayoutsManagementMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('boom');
  return <div>Healthy payout section</div>;
}

describe('AdminFinancePayoutsManagementSectionErrorBoundary', () => {
  it('captures section errors, reports sanitized context, and retries cleanly', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();
    const { rerender } = render(
      <AdminFinancePayoutsManagementSectionErrorBoundary sectionId="kpis" onRetry={onRetry}>
        <ThrowingChild shouldThrow />
      </AdminFinancePayoutsManagementSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('sectionError.title')).toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ module: 'finance_payouts_management:kpis' }),
    );

    rerender(
      <AdminFinancePayoutsManagementSectionErrorBoundary sectionId="kpis" onRetry={onRetry}>
        <ThrowingChild shouldThrow={false} />
      </AdminFinancePayoutsManagementSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sectionError.retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy payout section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
