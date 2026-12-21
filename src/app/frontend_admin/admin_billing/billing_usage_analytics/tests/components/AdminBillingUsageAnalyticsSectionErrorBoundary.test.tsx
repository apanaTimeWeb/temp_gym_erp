// RESPONSIBILITY: Verifies section ErrorBoundary isolates render crashes and recovers on Retry.
// DATA FLOW: Throwing child -> SectionErrorBoundary -> localized alert -> Retry -> recovered child.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_usage_analytics/locales/admin_billing_usage_analytics_en.json';
import { AdminBillingUsageAnalyticsSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/components/shell/AdminBillingUsageAnalyticsSectionErrorBoundary';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

function CrashOnce({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) throw new Error('boom');
  return <div>Recovered usage section</div>;
}

describe('AdminBillingUsageAnalyticsSectionErrorBoundary', () => {
  it('catches render errors and recovers when Retry is clicked', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminBillingUsageAnalyticsSectionErrorBoundary sectionName="metrics">
          <CrashOnce shouldCrash={true} />
        </AdminBillingUsageAnalyticsSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('usage-analytics-section-error-metrics')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminBillingUsageAnalyticsSectionErrorBoundary sectionName="metrics">
          <CrashOnce shouldCrash={false} />
        </AdminBillingUsageAnalyticsSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered usage section')).toBeTruthy();
    spy.mockRestore();
  });
});
