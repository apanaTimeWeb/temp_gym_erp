import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_states_and_feedback/SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary';
import hiMessages from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/locales/superadmin_communication_broadcasts_campaigns_hi.json';
import { maskBroadcastPhoneDisplay } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFeedback';

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

function BrokenChild(): never {
  throw new Error('Synthetic broadcasts crash');
}

describe('communication_broadcasts_campaigns phone masking, boundary, and HI locale safety', () => {
  it('masks raw phone digits safely while handling missing values', () => {
    expect(maskBroadcastPhoneDisplay('+91 98765 43210')).toBe('••••••••3210');
    expect(maskBroadcastPhoneDisplay('123')).toBe('••••');
    expect(maskBroadcastPhoneDisplay('N/A')).toBe('—');
    expect(maskBroadcastPhoneDisplay(null)).toBe('—');
  });

  it('links SectionErrorBoundary alert to localized heading via aria-labelledby', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary>
            <BrokenChild />
          </SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary>
        </NextIntlClientProvider>,
      );
      const alert = screen.getByTestId('superadmin_communication_broadcasts-section-error-boundary');
      const labelledBy = alert.getAttribute('aria-labelledby');
      expect(labelledBy).toBeTruthy();
      expect(document.getElementById(labelledBy as string)?.textContent).toBeTruthy();
      expect(hiMessages.superadmin_communication_broadcasts.ui.broadcast_saved_success).toBe('ब्रॉडकास्ट सफलतापूर्वक सहेजा गया।');
      expect(hiMessages.superadmin_communication_broadcasts.ui.broadcast_deleted_success).toBe('ब्रॉडकास्ट सफलतापूर्वक हटाया गया।');
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});
