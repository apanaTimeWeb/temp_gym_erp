// RESPONSIBILITY: Integration tests for AdminCommunicationWhatsAppCampaignsManagementMain covering standalone EN/HI rendering, raw error redaction, and safe 4xx error details.
// DATA FLOW: Real EN/HI locale JSON + QueryClient -> Main UI assertions.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { StatusCodes } from 'http-status-codes';
import enMessages from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/locales/admin_communication_whatsapp_campaigns_en.json';
import hiMessages from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/locales/admin_communication_whatsapp_campaigns_hi.json';
import AdminCommunicationWhatsAppCampaignsManagementMain from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/components/main_view/AdminCommunicationWhatsAppCampaignsManagementMain';
import { AdminCampaignsApi } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/api/admin_communication_whatsapp_campaigns_api';
import { AdminCommunicationWhatsAppCampaignsManagementApiResponseError } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/utils/AdminCommunicationWhatsAppCampaignsManagementApiResponse';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/api/admin_communication_whatsapp_campaigns_api', () => ({
  AdminCampaignsApi: {
    fetchAudiences: vi.fn(),
    fetchTemplates: vi.fn(),
    fetchRecipients: vi.fn(),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminCommunicationWhatsAppCampaignsManagementMain />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminCommunicationWhatsAppCampaignsManagementMain standalone EN/HI & safe errors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redacts raw Error messages and surfaces safe 4xx domain messages', async () => {
    vi.mocked(AdminCampaignsApi.fetchAudiences).mockRejectedValueOnce(new Error('SQL secret stack leak'));
    vi.mocked(AdminCampaignsApi.fetchTemplates).mockRejectedValueOnce(
      new AdminCommunicationWhatsAppCampaignsManagementApiResponseError({
        success: false,
        message: 'WhatsApp template quota exceeded',
        data: null,
        errorCode: 'TEMPLATE_QUOTA_EXCEEDED',
        statusCode: StatusCodes.TOO_MANY_REQUESTS,
        requestId: '33333333-3333-4333-8333-333333333333',
      }),
    );
    renderMain('en');

    await screen.findByText('Unable to load campaign audiences.');
    await screen.findByText('WhatsApp template quota exceeded');
    expect(document.body.textContent).not.toContain('SQL secret stack leak');
  });

  it('renders Hindi standalone workspace with semantic h1 and zero raw translation keys', async () => {
    vi.mocked(AdminCampaignsApi.fetchAudiences).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: [],
      requestId: '11111111-1111-4111-8111-111111111111',
    } as never);
    vi.mocked(AdminCampaignsApi.fetchTemplates).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: [],
      requestId: '22222222-2222-4222-8222-222222222222',
    } as never);
    renderMain('hi');

    await screen.findByText('इस अभियान के लिए कोई ऑडियंस उपलब्ध नहीं है।');
    expect(screen.getByRole('heading', { level: 1, name: 'वैश्विक मार्केटिंग और CRM' })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/campaigns\.(admin_|Admin)|admin_communication_whatsapp_campaigns\./);
  });
});
