// RESPONSIBILITY: Verifies AdminSalesMembershipGrowthReportSectionErrorBoundary isolates render failures and recovers on retry.
// DATA FLOW: throwing child → section boundary → monitoring log + alert UI → retry recovery.

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminSalesMembershipGrowthReportSectionErrorBoundary from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/components/AdminSalesMembershipGrowthReportSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_sales/sales_membership_growth_report/utils/AdminSalesMembershipGrowthReportMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

describe('AdminSalesMembershipGrowthReportSectionErrorBoundary', () => {
  it('renders alert fallback with h2 and recovers on retry', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;
    function Flaky() {
      if (shouldThrow) throw new Error('Render boom');
      return <div>Recovered growth report</div>;
    }

    render(
      <AdminSalesMembershipGrowthReportSectionErrorBoundary sectionId="membership">
        <Flaky />
      </AdminSalesMembershipGrowthReportSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('sales_membership_growth_report.section_error_title');
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'reports.admin_reports_main.retry' }));
    expect(screen.getByText('Recovered growth report')).toBeInTheDocument();
    spy.mockRestore();
  });
});
