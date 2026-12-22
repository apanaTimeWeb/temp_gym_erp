import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminSupportTicketsManagementErrorBoundary } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/SuperadminSupportTicketsManagementErrorBoundary';
import { PriorityColors } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/constants/superadmin_support_tickets_management.constants';
import hiMessages from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/locales/superadmin_support_tickets_management_hi.json';

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

function BrokenChild(): never {
  throw new Error('Synthetic tickets crash');
}

describe('support_tickets_management boundary, tokens, and HI locale safety', () => {
  it('links ErrorBoundary alert to heading via aria-labelledby and logs sanitized metadata', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <SuperadminSupportTicketsManagementErrorBoundary>
            <BrokenChild />
          </SuperadminSupportTicketsManagementErrorBoundary>
        </NextIntlClientProvider>,
      );
      const alert = screen.getByTestId('SuperadminSupportTicketsManagementErrorBoundary-state');
      const heading = screen.getByTestId('SuperadminSupportTicketsManagementErrorBoundary-error-message');
      expect(alert).toHaveAttribute('aria-labelledby', heading.getAttribute('id'));
      expect(logger.error).toHaveBeenCalledWith(
        'Support tickets error boundary caught error',
        expect.objectContaining({ name: 'Error', hasStack: true }),
      );
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('uses canonical *-text contrast tokens and typographic Hindi ellipses', () => {
    expect(PriorityColors.CRITICAL).toContain('text-danger-text');
    expect(hiMessages.superadmin_support_tickets.module.ui.saving).toBe('सहेजा जा रहा है…');
    expect(hiMessages.superadmin_support_tickets.module.ui.sending).toBe('भेजा जा रहा है…');
    expect(hiMessages.superadmin_support_tickets.module.ui.updating).toBe('अपडेट किया जा रहा है…');
  });
});
