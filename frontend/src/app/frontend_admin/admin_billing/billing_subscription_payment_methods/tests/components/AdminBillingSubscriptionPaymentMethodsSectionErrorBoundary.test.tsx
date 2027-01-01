// RESPONSIBILITY: Regression tests verifying SectionErrorBoundary isolates section crashes and supports Retry recovery.
// DATA FLOW: Throwing child -> AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary -> localized fallback -> Retry.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/locales/admin_billing_subscription_payment_methods_en.json';
import { AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/shell/AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary';

function MaybeThrow({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('internal payment secret stack');
  return <div>Recovered payment methods</div>;
}

describe('AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary', () => {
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
              <AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary sectionName="payment-methods">
                <MaybeThrow shouldThrow={shouldThrow} />
              </AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary>
              <div>Sibling stays usable</div>
            </div>
          </NextIntlClientProvider>
        );
      }

      render(<Wrapper />);
      expect(screen.getByTestId('payment-methods-section-error-payment-methods')).toBeTruthy();
      expect(screen.getByText('Sibling stays usable')).toBeTruthy();
      expect(document.body.textContent).not.toContain('internal payment secret stack');

      fireEvent.click(screen.getByRole('button', { name: 'fix' }));
      fireEvent.click(screen.getByTestId('payment-methods-section-retry-payment-methods'));
      expect(screen.getByText('Recovered payment methods')).toBeTruthy();
    } finally {
      spy.mockRestore();
    }
  });
});
