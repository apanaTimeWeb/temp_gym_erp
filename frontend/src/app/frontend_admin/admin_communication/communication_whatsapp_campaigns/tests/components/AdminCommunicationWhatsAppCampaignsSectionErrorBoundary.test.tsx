// RESPONSIBILITY: Verifies section ErrorBoundary isolates render crashes and recovers on Retry.
// DATA FLOW: Throwing child -> SectionErrorBoundary -> localized alert -> Retry -> recovered child.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/locales/admin_communication_whatsapp_campaigns_en.json';
import { AdminCommunicationWhatsAppCampaignsSectionErrorBoundary } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/components/shell/AdminCommunicationWhatsAppCampaignsSectionErrorBoundary';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

function CrashOnce({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) throw new Error('boom');
  return <div>Recovered campaigns section</div>;
}

describe('AdminCommunicationWhatsAppCampaignsSectionErrorBoundary', () => {
  it('catches render errors and recovers when Retry is clicked', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminCommunicationWhatsAppCampaignsSectionErrorBoundary sectionName="queue">
          <CrashOnce shouldCrash={true} />
        </AdminCommunicationWhatsAppCampaignsSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('campaigns-section-error-queue')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminCommunicationWhatsAppCampaignsSectionErrorBoundary sectionName="queue">
          <CrashOnce shouldCrash={false} />
        </AdminCommunicationWhatsAppCampaignsSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered campaigns section')).toBeTruthy();
    spy.mockRestore();
  });
});
