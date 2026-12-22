// RESPONSIBILITY: Verifies section-level error isolation and retry recovery for sales_pending_payments.
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSalesPendingPaymentsSectionErrorBoundary } from '@/app/frontend_admin/admin_sales/sales_pending_payments/components/shell/AdminSalesPendingPaymentsSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_sales/sales_pending_payments/utils/AdminSalesPendingPaymentsMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

function BrokenChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated render crash');
  return <div>Recovered content</div>;
}

describe('AdminSalesPendingPaymentsSectionErrorBoundary', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('catches a section error, renders alert fallback, and recovers on retry', () => {
    const view = render(
      <AdminSalesPendingPaymentsSectionErrorBoundary sectionName="pending_payments">
        <BrokenChild shouldThrow />
      </AdminSalesPendingPaymentsSectionErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    view.rerender(
      <AdminSalesPendingPaymentsSectionErrorBoundary sectionName="pending_payments">
        <BrokenChild shouldThrow={false} />
      </AdminSalesPendingPaymentsSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sales.SalesError.text_042c862e44' }));
    expect(screen.getByText('Recovered content')).toBeInTheDocument();
  });
});
