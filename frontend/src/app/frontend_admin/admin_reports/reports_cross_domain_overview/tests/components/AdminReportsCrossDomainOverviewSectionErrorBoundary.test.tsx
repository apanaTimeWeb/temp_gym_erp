// RESPONSIBILITY: Verifies AdminReportsCrossDomainOverviewSectionErrorBoundary isolates render failures and recovers on retry.
// DATA FLOW: throwing child → section boundary → logger call + alert UI → retry recovery.

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminReportsCrossDomainOverviewSectionErrorBoundary from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/components/AdminReportsCrossDomainOverviewSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

describe('AdminReportsCrossDomainOverviewSectionErrorBoundary', () => {
  it('renders localized alert fallback with h2 and recovers on retry', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;
    function Flaky() {
      if (shouldThrow) throw new Error('Render boom');
      return <div>Recovered reports section</div>;
    }

    render(
      <AdminReportsCrossDomainOverviewSectionErrorBoundary sectionId="chart">
        <Flaky />
      </AdminReportsCrossDomainOverviewSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('section_error_title');
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'error.retry' }));
    expect(screen.getByText('Recovered reports section')).toBeInTheDocument();
    spy.mockRestore();
  });
});
