// RESPONSIBILITY: Regression tests verifying SectionErrorBoundary isolates section crashes and supports Retry recovery.
// DATA FLOW: Throwing child -> AdminBillingSubscriptionPlansSectionErrorBoundary -> localized fallback -> Retry.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_plans/locales/admin_billing_subscription_plans_en.json';
import { AdminBillingSubscriptionPlansSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/shell/AdminBillingSubscriptionPlansSectionErrorBoundary';

function MaybeThrow({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('internal plan secret stack');
  return <div>Recovered plans</div>;
}

describe('AdminBillingSubscriptionPlansSectionErrorBoundary', () => {
  it('catches render errors without leaking raw internals and recovers on retry', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      let shouldThrow = true;
      function Wrapper() {
        const [, setTick] = React.useState(0);
        return (
          <NextIntlClientProvider locale="en" messages={enMessages}>
            <div>
              <button type="button" onClick={() => { shouldThrow = false; setTick((v) => v + 1); }}>fix</button>
              <AdminBillingSubscriptionPlansSectionErrorBoundary sectionName="plan-cards">
                <MaybeThrow shouldThrow={shouldThrow} />
              </AdminBillingSubscriptionPlansSectionErrorBoundary>
              <div>Sibling stays usable</div>
            </div>
          </NextIntlClientProvider>
        );
      }

      render(<Wrapper />);
      expect(screen.getByTestId('subscription-plans-section-error-plan-cards')).toBeTruthy();
      expect(screen.getByText('Sibling stays usable')).toBeTruthy();
      expect(document.body.textContent).not.toContain('internal plan secret stack');

      fireEvent.click(screen.getByRole('button', { name: 'fix' }));
      fireEvent.click(screen.getByTestId('subscription-plans-section-retry-plan-cards'));
      expect(screen.getByText('Recovered plans')).toBeTruthy();
    } finally {
      spy.mockRestore();
    }
  });
});
