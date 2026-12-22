// RESPONSIBILITY: Regression tests verifying SectionErrorBoundary isolates section crashes and supports Retry recovery.
// DATA FLOW: Throwing child -> AdminBillingPlansCatalogSectionErrorBoundary -> localized fallback -> Retry.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_plans_catalog/locales/admin_billing_plans_catalog_en.json';
import { AdminBillingPlansCatalogSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/shell/AdminBillingPlansCatalogSectionErrorBoundary';

function MaybeThrow({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('internal secret crash stack');
  return <div>Recovered plans</div>;
}

describe('AdminBillingPlansCatalogSectionErrorBoundary', () => {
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
              <AdminBillingPlansCatalogSectionErrorBoundary sectionName="grid">
                <MaybeThrow shouldThrow={shouldThrow} />
              </AdminBillingPlansCatalogSectionErrorBoundary>
              <div>Sibling stays usable</div>
            </div>
          </NextIntlClientProvider>
        );
      }

      render(<Wrapper />);
      expect(screen.getByTestId('plans-section-error-grid')).toBeTruthy();
      expect(screen.getByText('Sibling stays usable')).toBeTruthy();
      expect(document.body.textContent).not.toContain('internal secret crash stack');

      fireEvent.click(screen.getByRole('button', { name: 'fix' }));
      fireEvent.click(screen.getByTestId('plans-section-retry-grid'));
      expect(screen.getByText('Recovered plans')).toBeTruthy();
    } finally {
      spy.mockRestore();
    }
  });
});
