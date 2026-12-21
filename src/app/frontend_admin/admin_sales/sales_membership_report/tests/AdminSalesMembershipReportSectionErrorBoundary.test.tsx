// RESPONSIBILITY: Verifies section-level error isolation and retry recovery for sales_membership_report.
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSalesMembershipReportSectionErrorBoundary } from '@/app/frontend_admin/admin_sales/sales_membership_report/components/shell/AdminSalesMembershipReportSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_sales/sales_membership_report/utils/AdminSalesMembershipReportMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

function BrokenChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated render crash');
  return <div>Recovered content</div>;
}

describe('AdminSalesMembershipReportSectionErrorBoundary', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('catches a section error, renders an alert fallback, and recovers on retry', () => {
    const view = render(
      <AdminSalesMembershipReportSectionErrorBoundary sectionName="membership_report">
        <BrokenChild shouldThrow />
      </AdminSalesMembershipReportSectionErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('sales.SalesError.text_2dc9d37464')).toBeInTheDocument();
    view.rerender(
      <AdminSalesMembershipReportSectionErrorBoundary sectionName="membership_report">
        <BrokenChild shouldThrow={false} />
      </AdminSalesMembershipReportSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sales.SalesError.text_042c862e44' }));
    expect(screen.getByText('Recovered content')).toBeInTheDocument();
  });
});
