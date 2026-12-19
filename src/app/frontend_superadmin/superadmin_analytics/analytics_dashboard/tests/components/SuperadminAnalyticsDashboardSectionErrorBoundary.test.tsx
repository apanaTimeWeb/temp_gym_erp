import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SuperadminAnalyticsDashboardSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/SuperadminAnalyticsDashboardSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
const loggerError = vi.hoisted(() => vi.fn());
vi.mock('@/lib/logger', () => ({ logger: { error: loggerError, warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

describe('SuperadminAnalyticsDashboardSectionErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    loggerError.mockClear();
  });

  it('catches child crash, binds aria-labelledby, logs sanitized metadata, and restores section content when retry is clicked', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const user = userEvent.setup();
    let shouldThrow = true;

    function CrashableChild() {
      if (shouldThrow) throw new Error('Chart render failure');
      return <div>Recovered chart section</div>;
    }

    render(
      <SuperadminAnalyticsDashboardSectionErrorBoundary sectionName="primary_charts">
        <CrashableChild />
      </SuperadminAnalyticsDashboardSectionErrorBoundary>,
    );

    const section = screen.getByTestId('analytics_dashboard-section-boundary-primary_charts');
    const heading = screen.getByRole('heading', { name: 'ui.boundary_title' });
    expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(loggerError).toHaveBeenCalledWith(
      'analytics_dashboard section error boundary caught render failure',
      expect.objectContaining({ sectionName: 'primary_charts', name: 'Error', hasStack: true }),
    );
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: 'ui.boundary_retry' }));
    expect(screen.getByText('Recovered chart section')).toBeInTheDocument();
  });
});
