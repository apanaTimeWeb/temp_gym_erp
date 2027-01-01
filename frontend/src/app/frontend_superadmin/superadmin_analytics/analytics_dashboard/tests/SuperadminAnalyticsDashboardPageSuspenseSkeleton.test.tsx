import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import SuperadminAnalyticsDashboardPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/SuperadminAnalyticsDashboardPageSuspenseSkeleton';
import SuperadminAnalyticsDashboardHarness from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/tests/harness/SuperadminAnalyticsDashboardHarness';

describe('analytics_dashboard suspense isolation', () => {
  it('exposes a stable localized busy status in EN and HI without an external feature import', () => {
    const { rerender } = render(
      <SuperadminAnalyticsDashboardHarness locale="en">
        <SuperadminAnalyticsDashboardPageSuspenseSkeleton />
      </SuperadminAnalyticsDashboardHarness>,
    );
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.getAttribute('aria-label')).toBe('Loading page');

    rerender(
      <SuperadminAnalyticsDashboardHarness locale="hi">
        <SuperadminAnalyticsDashboardPageSuspenseSkeleton />
      </SuperadminAnalyticsDashboardHarness>,
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('पृष्ठ लोड हो रहा है');
  });
});
