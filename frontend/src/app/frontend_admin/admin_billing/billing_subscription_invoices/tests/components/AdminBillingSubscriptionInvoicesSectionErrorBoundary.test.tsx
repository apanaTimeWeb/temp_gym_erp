// RESPONSIBILITY: Regression tests verifying SectionErrorBoundary isolates section crashes and supports Retry recovery.
// DATA FLOW: Throwing child -> AdminBillingSubscriptionInvoicesSectionErrorBoundary -> localized fallback -> Retry.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/locales/admin_billing_subscription_invoices_en.json';
import { AdminBillingSubscriptionInvoicesSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/shell/AdminBillingSubscriptionInvoicesSectionErrorBoundary';

function MaybeThrow({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('internal invoice secret stack');
  return <div>Recovered invoices</div>;
}

describe('AdminBillingSubscriptionInvoicesSectionErrorBoundary', () => {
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
              <AdminBillingSubscriptionInvoicesSectionErrorBoundary sectionName="invoices">
                <MaybeThrow shouldThrow={shouldThrow} />
              </AdminBillingSubscriptionInvoicesSectionErrorBoundary>
              <div>Sibling stays usable</div>
            </div>
          </NextIntlClientProvider>
        );
      }

      render(<Wrapper />);
      expect(screen.getByTestId('invoices-section-error-invoices')).toBeTruthy();
      expect(screen.getByText('Sibling stays usable')).toBeTruthy();
      expect(document.body.textContent).not.toContain('internal invoice secret stack');

      fireEvent.click(screen.getByRole('button', { name: 'fix' }));
      fireEvent.click(screen.getByTestId('invoices-section-retry-invoices'));
      expect(screen.getByText('Recovered invoices')).toBeTruthy();
    } finally {
      spy.mockRestore();
    }
  });
});
