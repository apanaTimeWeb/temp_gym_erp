import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { SuperadminCommunicationMessagingCenterSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_states_and_feedback/SuperadminCommunicationMessagingCenterSectionErrorBoundary';
import { SuperadminCommunicationMessagingCenterEmptyState } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_tabs/SuperadminCommunicationMessagingCenterEmptyState';
import hiMessages from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/locales/superadmin_communication_messaging_center_hi.json';
import { SuperadminCommunicationMessagingFormatCurrency } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/utils/SuperadminCommunicationMessagingCenterFormatCurrency';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

function BrokenChild(): never {
  throw new Error('Synthetic messaging crash');
}

describe('communication_messaging_center currency, boundary, and HI locale safety', () => {
  it('formats trimmed/lowercase ISO codes, 0/3-digit subunits, and guards non-finite values', () => {
    expect(SuperadminCommunicationMessagingFormatCurrency(250050, ' inr ', 'en-IN')).toContain('2,500.50');
    expect(SuperadminCommunicationMessagingFormatCurrency(500, 'jpy', 'ja-JP')).toContain('500');
    expect(SuperadminCommunicationMessagingFormatCurrency(1234, 'kwd', 'en-US')).toContain('1.234');
    expect(SuperadminCommunicationMessagingFormatCurrency(Number.NaN, 'INR', 'en-IN')).toBe('—');
    expect(SuperadminCommunicationMessagingFormatCurrency(Number.POSITIVE_INFINITY, 'INR', 'en-IN')).toBe('—');
  });

  it('links SectionErrorBoundary alert to localized heading via aria-labelledby', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <SuperadminCommunicationMessagingCenterSectionErrorBoundary>
            <BrokenChild />
          </SuperadminCommunicationMessagingCenterSectionErrorBoundary>
        </NextIntlClientProvider>,
      );

      const alert = screen.getByTestId('superadmin_communication_messaging-section-error-boundary');
      const labelledBy = alert.getAttribute('aria-labelledby');
      expect(labelledBy).toBeTruthy();
      expect(document.getElementById(labelledBy as string)?.textContent).toBeTruthy();
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('renders Hindi empty-state copy with translated gym search and action_succeeded keys', () => {
    expect(hiMessages.superadmin_communication_messaging.ui.search_superadmin_gyms_e38120a).toBe('जिम खोजें…');
    expect(hiMessages.superadmin_communication_messaging.ui.action_succeeded).toBe('संदेश सफलतापूर्वक भेजा गया।');
    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <table>
          <tbody>
            <SuperadminCommunicationMessagingCenterEmptyState />
          </tbody>
        </table>
      </NextIntlClientProvider>,
    );
    expect(screen.getByText(hiMessages.superadmin_communication_messaging.ui.no_messages_match_the_current_search_and_filters_041135b)).toBeInTheDocument();
  });
});
