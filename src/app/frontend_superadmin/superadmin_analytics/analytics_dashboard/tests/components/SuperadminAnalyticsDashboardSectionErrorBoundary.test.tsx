import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SuperadminAnalyticsDashboardSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/SuperadminAnalyticsDashboardSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

describe('SuperadminAnalyticsDashboardSectionErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('catches child crash and restores section content when retry is clicked', async () => {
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

    expect(screen.getByTestId('analytics_dashboard-section-boundary-primary_charts')).toBeInTheDocument();
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: 'ui.boundary_retry' }));
    expect(screen.getByText('Recovered chart section')).toBeInTheDocument();
  });
});
