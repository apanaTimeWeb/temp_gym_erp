// RESPONSIBILITY: Verifies section-level error isolation, safe messaging, and retry recovery for AdminDashboardOverviewSectionErrorBoundary.
// DATA FLOW: throwing child -> AdminDashboardOverviewSectionErrorBoundary -> localized alert + retry -> recovered child

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminDashboardOverviewSectionErrorBoundary } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/shell/AdminDashboardOverviewSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewMonitoring';

vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

function FlakyWidget({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Secret DB password=12345');
  }
  return <div data-testid="healthy-widget">Widget Ready</div>;
}

describe('AdminDashboardOverviewSectionErrorBoundary', () => {
  it('isolates section crashes, masks raw error text, logs safely, and recovers on retry', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    let shouldThrow = true;

    const { rerender } = render(
      <AdminDashboardOverviewSectionErrorBoundary sectionId="kpis">
        <FlakyWidget shouldThrow={shouldThrow} />
      </AdminDashboardOverviewSectionErrorBoundary>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.queryByText(/password=12345/i)).not.toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(expect.any(Error), {
      module: 'dashboard_overview:kpis',
    });

    shouldThrow = false;
    rerender(
      <AdminDashboardOverviewSectionErrorBoundary sectionId="kpis">
        <FlakyWidget shouldThrow={shouldThrow} />
      </AdminDashboardOverviewSectionErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: /retry section/i }));
    expect(screen.getByTestId('healthy-widget')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
