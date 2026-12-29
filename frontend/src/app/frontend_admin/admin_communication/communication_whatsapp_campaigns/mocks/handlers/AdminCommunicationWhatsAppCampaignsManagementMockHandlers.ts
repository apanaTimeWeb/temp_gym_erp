// RESPONSIBILITY: Owns MSW handlers for Campaigns API contracts.
// DATA FLOW: Campaigns API client → module-owned MSW handler → fixture → Query/UI.

import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { ADMIN_CAMPAIGNS_API } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/config/admin_communication_whatsapp_campaigns.url_config';
import {
  ADMIN_CAMPAIGNS_AUDIENCES,
  ADMIN_CAMPAIGNS_RECIPIENTS_EXPIRING,
  ADMIN_CAMPAIGNS_RECIPIENTS_PENDING,
  ADMIN_CAMPAIGNS_TEMPLATES,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/mocks/fixtures/AdminCommunicationWhatsAppCampaignsManagementMockFixtures';

function parsePositiveInt(raw: string | null, fallback: number, max: number): number {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return fallback;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) ? Math.min(parsed, max) : fallback;
}

export const adminCampaignsMockHandlers = [
  http.get(`*${ADMIN_CAMPAIGNS_API.audiences}`, () =>
    HttpResponse.json({ success: true, message: 'Success', data: ADMIN_CAMPAIGNS_AUDIENCES, requestId: globalThis.crypto.randomUUID() })),
  http.get(`*${ADMIN_CAMPAIGNS_API.templates}`, () =>
    HttpResponse.json({ success: true, message: 'Success', data: ADMIN_CAMPAIGNS_TEMPLATES, requestId: globalThis.crypto.randomUUID() })),
  http.get(`*${ADMIN_CAMPAIGNS_API.recipients}`, ({ request }) => {
    const url = new URL(request.url);
    const audienceId = (url.searchParams.get('audienceId') ?? '').trim().toUpperCase();
    const matched = audienceId === 'PENDING_FEES'
      ? ADMIN_CAMPAIGNS_RECIPIENTS_PENDING
      : audienceId === 'EXPIRING_SOON'
        ? ADMIN_CAMPAIGNS_RECIPIENTS_EXPIRING
        : audienceId === 'ALL_ACTIVE'
          ? [...ADMIN_CAMPAIGNS_RECIPIENTS_PENDING, ...ADMIN_CAMPAIGNS_RECIPIENTS_EXPIRING]
          : null;
    if (matched === null) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Audience identifier must be PENDING_FEES, EXPIRING_SOON, or ALL_ACTIVE.',
          data: null,
          errorCode: 'CAMPAIGNS.AUDIENCE.INVALID',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: globalThis.crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const page = parsePositiveInt(url.searchParams.get('page'), 1, 10_000);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 50, 100);
    const total = matched.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    return HttpResponse.json({
      success: true,
      message: 'Success',
      data: { recipients: matched.slice(start, start + limit) },
      meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      requestId: globalThis.crypto.randomUUID(),
    });
  }),
];
