import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import SuperadminAuditComplianceDashboardSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_states_and_feedback/SuperadminAuditComplianceDashboardSectionErrorBoundary';
import hiMessages from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/locales/superadmin_audit_compliance_dashboard_hi.json';

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

function BrokenChild(): never {
  throw new Error('Synthetic compliance crash');
}

describe('audit_compliance_dashboard error boundary and HI locale safety', () => {
  it('links SectionErrorBoundary alert to localized heading via aria-labelledby and logs sanitized metadata', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <SuperadminAuditComplianceDashboardSectionErrorBoundary>
            <BrokenChild />
          </SuperadminAuditComplianceDashboardSectionErrorBoundary>
        </NextIntlClientProvider>,
      );
      const alert = screen.getByTestId('superadmin_audit_compliance-section-error-boundary');
      const labelledBy = alert.getAttribute('aria-labelledby');
      expect(labelledBy).toBeTruthy();
      expect(document.getElementById(labelledBy as string)?.textContent).toBeTruthy();
      expect(logger.error).toHaveBeenCalledWith(
        'Compliance Dashboard section render failure',
        expect.objectContaining({ name: 'Error', hasStack: true }),
      );
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});
