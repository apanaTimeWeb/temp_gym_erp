// RESPONSIBILITY: Owns MSW handlers for Campaigns API contracts.
// DATA FLOW: Campaigns API client → module-owned MSW handler → fixture → Query/UI.

import { http, HttpResponse } from 'msw';
import { ADMIN_CAMPAIGNS_API } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/config/admin_communication_whatsapp_campaigns.url_config';
import {
  ADMIN_CAMPAIGNS_AUDIENCES,
  ADMIN_CAMPAIGNS_RECIPIENTS_EXPIRING,
  ADMIN_CAMPAIGNS_RECIPIENTS_PENDING,
  ADMIN_CAMPAIGNS_TEMPLATES,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/mocks/fixtures/AdminCommunicationWhatsAppCampaignsManagementMockFixtures';

export const adminCampaignsMockHandlers = [
  http.get(`*${ADMIN_CAMPAIGNS_API.audiences}`, () =>
    HttpResponse.json({ success: true, message: 'Success', data: ADMIN_CAMPAIGNS_AUDIENCES , requestId: globalThis.crypto.randomUUID() })),
  http.get(`*${ADMIN_CAMPAIGNS_API.templates}`, () =>
    HttpResponse.json({ success: true, message: 'Success', data: ADMIN_CAMPAIGNS_TEMPLATES , requestId: globalThis.crypto.randomUUID() })),
  http.get(`*${ADMIN_CAMPAIGNS_API.recipients}`, ({ request }) => {
    const audienceId = new URL(request.url).searchParams.get('audienceId') ?? '';
    const recipients = audienceId === 'a2773a7c-c2e3-4511-b48d-fc9c6bc8b9cc'
      ? ADMIN_CAMPAIGNS_RECIPIENTS_PENDING
      : audienceId === 'a7aa543a-a411-4f63-b8ef-66588fca765e'
        ? ADMIN_CAMPAIGNS_RECIPIENTS_EXPIRING
        : audienceId === 'aa600a04-4137-4c26-aaff-1a574c653968'
          ? [...ADMIN_CAMPAIGNS_RECIPIENTS_PENDING, ...ADMIN_CAMPAIGNS_RECIPIENTS_EXPIRING]
          : [];
    return HttpResponse.json({ success: true, message: 'Success', data: { recipients } , requestId: globalThis.crypto.randomUUID() });
  }),
];
