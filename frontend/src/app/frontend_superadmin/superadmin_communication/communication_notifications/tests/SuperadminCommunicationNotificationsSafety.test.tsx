import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { SuperadminCommunicationNotificationsEmptyState } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/components/SuperadminCommunicationNotificationsEmptyState';
import { SuperadminCommunicationNotificationsSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/components/SuperadminCommunicationNotificationsSectionErrorBoundary';
import hiMessages from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/locales/superadmin_communication_notifications_hi.json';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

function BrokenChild(): never {
  throw new Error('Synthetic notifications crash');
}

describe('communication_notifications HI locale and error boundary safety', () => {
  it('renders Hindi empty-state copy and keeps translated typographic ellipses', () => {
    expect(hiMessages.superadmin_communication_notifications.ui.search_superadmin_gyms_e38120a).toBe('जिम खोजें…');
    expect(hiMessages.superadmin_communication_notifications.ui.loading_notifications).toBe('सूचनाएँ लोड हो रही हैं…');

    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <SuperadminCommunicationNotificationsEmptyState />
      </NextIntlClientProvider>,
    );

    expect(screen.getByTestId('communication_notifications-empty-state')).toHaveTextContent('कोई सूचना नहीं है');
  });

  it('links SectionErrorBoundary alert to its localized heading via aria-labelledby', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <SuperadminCommunicationNotificationsSectionErrorBoundary>
            <BrokenChild />
          </SuperadminCommunicationNotificationsSectionErrorBoundary>
        </NextIntlClientProvider>,
      );

      const alert = screen.getByTestId('communication_notifications-section-error-boundary');
      const labelledBy = alert.getAttribute('aria-labelledby');
      expect(labelledBy).toBeTruthy();
      expect(document.getElementById(labelledBy as string)?.textContent).toBeTruthy();
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});
