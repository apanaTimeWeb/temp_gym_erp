// RESPONSIBILITY: Regression tests for campaigns canonical audience enum parity, pagination meta, 400 validation, and masked phone safety.
// DATA FLOW: Fetch/MSW -> campaigns mock handlers -> enum/meta/PII assertions.

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import { adminCampaignsMockHandlers } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/mocks/handlers/AdminCommunicationWhatsAppCampaignsManagementMockHandlers';
import { adminCampaignsAudiencesResponseSchema } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/schemas/AdminCommunicationWhatsAppCampaignsManagementSchemas';
import { buildAdminWhatsAppLink } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/utils/AdminCommunicationWhatsAppCampaignsManagementWhatsAppUtils';

const server = setupServer(...adminCampaignsMockHandlers);
const base = 'https://mock.example/api/v1/admin/campaigns';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('campaigns MSW & Rule 35 contract parity', () => {
  it('returns canonical audience IDs with memberCount validated by Zod', async () => {
    const res = await fetch(`${base}/audiences`);
    expect(res.status).toBe(StatusCodes.OK);
    const body = await res.json() as { data: unknown };
    const parsed = adminCampaignsAudiencesResponseSchema.parse(body.data);
    expect(parsed.map((a) => a.id)).toEqual(['PENDING_FEES', 'EXPIRING_SOON', 'ALL_ACTIVE']);
    expect(parsed.every((a) => typeof a.memberCount === 'number' && a.memberCount >= 0)).toBe(true);
  });

  it('paginates canonical recipients with meta and rejects invalid audienceId with 400', async () => {
    const okRes = await fetch(`${base}/recipients?audienceId=ALL_ACTIVE&page=1&limit=2`);
    expect(okRes.status).toBe(StatusCodes.OK);
    const okBody = await okRes.json() as {
      data: { recipients: Array<{ phone: string }> };
      meta: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
    };
    expect(okBody.data.recipients).toHaveLength(2);
    expect(okBody.meta).toEqual({ total: 6, page: 1, limit: 2, totalPages: 3, hasNextPage: true, hasPrevPage: false });
    expect(buildAdminWhatsAppLink(okBody.data.recipients[0]?.phone ?? '', 'Hello')).toBe('');

    const badRes = await fetch(`${base}/recipients?audienceId=UNKNOWN`);
    expect(badRes.status).toBe(StatusCodes.BAD_REQUEST);
    const badBody = await badRes.json() as { errorCode: string };
    expect(badBody.errorCode).toBe('CAMPAIGNS.AUDIENCE.INVALID');
  });
});
