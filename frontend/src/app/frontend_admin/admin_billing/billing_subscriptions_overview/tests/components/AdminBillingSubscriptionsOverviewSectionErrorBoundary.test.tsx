// RESPONSIBILITY: Verifies section ErrorBoundary isolates render crashes and recovers on Retry.
// DATA FLOW: Throwing child -> SectionErrorBoundary -> localized alert -> Retry -> recovered child.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/locales/admin_billing_subscriptions_overview_en.json';
import { AdminBillingSubscriptionsOverviewSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/shell/AdminBillingSubscriptionsOverviewSectionErrorBoundary';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

function CrashOnce({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) throw new Error('boom');
  return <div>Recovered KPI section</div>;
}

describe('AdminBillingSubscriptionsOverviewSectionErrorBoundary', () => {
  it('catches render errors and recovers when Retry is clicked', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminBillingSubscriptionsOverviewSectionErrorBoundary sectionName="kpis">
          <CrashOnce shouldCrash={true} />
        </AdminBillingSubscriptionsOverviewSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('subscriptions-overview-section-error-kpis')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminBillingSubscriptionsOverviewSectionErrorBoundary sectionName="kpis">
          <CrashOnce shouldCrash={false} />
        </AdminBillingSubscriptionsOverviewSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered KPI section')).toBeTruthy();
    spy.mockRestore();
  });
});
