import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminDashboardOverviewErrorBoundary } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
const ExplodingChild = ({ fail }: { fail: boolean }) => {
  if (fail) throw new Error('SENSITIVE_RENDER_FAILURE');
  return <span>Recovered content</span>;
};
describe('dashboard_overview local error boundary', () => {
  it('isolates a render failure, logs sanitized metadata only, and exposes an actionable retry', () => {
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { rerender } = render(<SuperadminDashboardOverviewErrorBoundary><ExplodingChild fail={true} /></SuperadminDashboardOverviewErrorBoundary>);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByText('SENSITIVE_RENDER_FAILURE')).toBeNull();
    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin dashboard error boundary caught render error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );
    expect(JSON.stringify(loggerSpy.mock.calls)).not.toContain('SENSITIVE_RENDER_FAILURE');
    rerender(<SuperadminDashboardOverviewErrorBoundary><ExplodingChild fail={false} /></SuperadminDashboardOverviewErrorBoundary>);
    fireEvent.click(screen.getByRole('button', { name: 'ui.boundary_retry' }));
    expect(screen.getByText('Recovered content')).toBeTruthy();
    loggerSpy.mockRestore();
    consoleSpy.mockRestore();
  });
});
