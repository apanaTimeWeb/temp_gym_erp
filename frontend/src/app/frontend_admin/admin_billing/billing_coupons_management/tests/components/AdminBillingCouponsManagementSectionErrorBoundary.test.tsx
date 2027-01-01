// RESPONSIBILITY: Regression tests verifying SectionErrorBoundary isolates section crashes and supports Retry recovery.
// DATA FLOW: Throwing child -> AdminBillingCouponsManagementSectionErrorBoundary -> localized fallback -> Retry.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_coupons_management/locales/admin_billing_coupons_management_en.json';
import { AdminBillingCouponsManagementSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/shell/AdminBillingCouponsManagementSectionErrorBoundary';

function MaybeThrow({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('internal secret crash stack');
  return <div>Recovered content</div>;
}

describe('AdminBillingCouponsManagementSectionErrorBoundary', () => {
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
              <AdminBillingCouponsManagementSectionErrorBoundary sectionName="kpis">
                <MaybeThrow shouldThrow={shouldThrow} />
              </AdminBillingCouponsManagementSectionErrorBoundary>
              <div>Sibling stays usable</div>
            </div>
          </NextIntlClientProvider>
        );
      }

      render(<Wrapper />);
      expect(screen.getByTestId('coupons-section-error-kpis')).toBeTruthy();
      expect(screen.getByText('Sibling stays usable')).toBeTruthy();
      expect(document.body.textContent).not.toContain('internal secret crash stack');

      fireEvent.click(screen.getByRole('button', { name: 'fix' }));
      fireEvent.click(screen.getByTestId('coupons-section-retry-kpis'));
      expect(screen.getByText('Recovered content')).toBeTruthy();
    } finally {
      spy.mockRestore();
    }
  });
});
