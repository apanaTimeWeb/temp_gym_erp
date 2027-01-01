import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SuperadminAnalyticsReportsCancellationsPanel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/reports_center_tabs/SuperadminAnalyticsReportsCancellationsPanel';
import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/config/superadmin_analytics_reports_cancellations.url_config';
import { MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/mocks/fixtures/SuperadminAnalyticsReportsCancellationsMockFixtures';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en-IN',
}));
vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="mocked-cancellations-donut" />,
}));
vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; children: string; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

describe('SuperadminAnalyticsReportsCancellationsPanel', () => {
  it('renders dedicated EmptyState with filter reset trigger when zero rows match', async () => {
    const user = userEvent.setup();
    const onClearFilters = vi.fn();

    render(
      <SuperadminAnalyticsReportsCancellationsPanel
        cancellationsData={[]}
        totalCancelledRevenue={0}
        avgDaysActive={0}
        isFiltered
        onClearFilters={onClearFilters}
      />,
    );

    expect(screen.getByTestId('analytics_reports_cancellations-empty-state')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ui.clear_all' }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });

  it('renders donut chart, summary stats, and centralized cross-module links for cancellations rows', () => {
    render(
      <SuperadminAnalyticsReportsCancellationsPanel
        cancellationsData={MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS}
        totalCancelledRevenue={3830000}
        avgDaysActive={488}
      />,
    );

    expect(screen.getByTestId('mocked-cancellations-donut')).toBeInTheDocument();
    const gymLink = screen.getByRole('link', { name: 'Power Gym' });
    expect(gymLink).toHaveAttribute(
      'href',
      `${SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES.GYMS_DIRECTORY}?search=Power%20Gym`,
    );
    const planLinks = screen.getAllByRole('link', { name: 'Enterprise' });
    expect(planLinks[0]).toHaveAttribute(
      'href',
      `${SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES.BILLING_PLANS}?search=Enterprise`,
    );
  });
});
