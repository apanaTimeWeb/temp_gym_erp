// RESPONSIBILITY: Verifies section-level error isolation and retry recovery for sales_store_sales.
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSalesStoreSalesSectionErrorBoundary } from '@/app/frontend_admin/admin_sales/sales_store_sales/components/shell/AdminSalesStoreSalesSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_sales/sales_store_sales/utils/AdminSalesStoreSalesMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

function BrokenChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated render crash');
  return <div>Recovered content</div>;
}

describe('AdminSalesStoreSalesSectionErrorBoundary', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('catches a section error, renders alert fallback, and recovers on retry', () => {
    const view = render(
      <AdminSalesStoreSalesSectionErrorBoundary sectionName="store_sales">
        <BrokenChild shouldThrow />
      </AdminSalesStoreSalesSectionErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    view.rerender(
      <AdminSalesStoreSalesSectionErrorBoundary sectionName="store_sales">
        <BrokenChild shouldThrow={false} />
      </AdminSalesStoreSalesSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sales.SalesError.text_042c862e44' }));
    expect(screen.getByText('Recovered content')).toBeInTheDocument();
  });
});
