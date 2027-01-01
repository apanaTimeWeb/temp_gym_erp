// RESPONSIBILITY: Unit tests for campaigns query controller, live audience counts, template mapping, PII phone masking, RAG output, and error guards.
// FLOW: Jest -> createCommCampaignsHarness() (zero Selenium/E2E/HTTP API testing).

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  CAMPAIGNS_LIMITS,
  CampaignAudienceCode,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';
import { CampaignRecipientsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-dto/admin-communication-whatsapp-campaigns-query.dto';
import {
  CampaignsBranchNotFoundException,
  CampaignsInvalidIdException,
  CampaignsQueryFailedException,
  CampaignsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-exceptions/admin-communication-whatsapp-campaigns.exceptions';
import { mapCampaignRecipientsToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-mappers/admin-communication-whatsapp-campaigns-rag.mapper';
import { maskPhoneNumber } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-mappers/admin-communication-whatsapp-campaigns.mapper';
import { CampaignTemplateType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/campaign-template.entity';
import {
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_BRANCH_ID,
  FIXTURE_MEMBER_ID,
  FIXTURE_TEMPLATE_ID,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-tests/fixtures/admin-communication-whatsapp-campaigns-mock-scenarios';
import { createCommCampaignsHarness } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-tests/harness/communication-whatsapp-campaigns.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-camp-test',
  permVersion: 1,
};

describe('AdminCommCampaignsQueryController & QueryService', () => {
  it('masks recipient phone numbers strictly to last 4 digits (Rule 35)', () => {
    expect(maskPhoneNumber('+919876543210')).toBe('••••••3210');
    expect(maskPhoneNumber('12')).toBe('••••••');
  });

  it('rejects unauthenticated requests with 401 across all 3 GET routes', async () => {
    const h = await createCommCampaignsHarness();
    await expect(h.queryController.fetchAudiences(undefined)).rejects.toThrow(CampaignsUnauthenticatedException);
    await expect(h.queryController.fetchTemplates(undefined)).rejects.toThrow(CampaignsUnauthenticatedException);
    await expect(
      h.queryController.fetchRecipients(undefined, { audienceId: CampaignAudienceCode.ALL_ACTIVE, page: 1, limit: 50 }),
    ).rejects.toThrow(CampaignsUnauthenticatedException);
  });

  it('returns real audience counts, templates, and masked recipients with RAG projection', async () => {
    const h = await createCommCampaignsHarness();
    h.readRepo.countAudiences.mockResolvedValueOnce({ pending_fees: 2, expiring_soon: 1, all_active: 5 });
    const aud = await h.queryController.fetchAudiences(ACTOR);
    expect(aud.data.map((a) => [a.id, a.memberCount])).toEqual([
      [CampaignAudienceCode.PENDING_FEES, 2],
      [CampaignAudienceCode.EXPIRING_SOON, 1],
      [CampaignAudienceCode.ALL_ACTIVE, 5],
    ]);

    h.readRepo.listActiveTemplates.mockResolvedValueOnce([
      { id: FIXTURE_TEMPLATE_ID, title: 'Fee Reminder', body: 'Hi {name}', template_type: CampaignTemplateType.FEE_REMINDER, branch_id: null, sort_order: 1 },
    ]);
    const tpl = await h.queryController.fetchTemplates(ACTOR);
    expect(tpl.data[0]?.type).toBe(CampaignTemplateType.FEE_REMINDER);

    h.recipientRepo.findRecipients.mockResolvedValueOnce({
      rows: [{ id: FIXTURE_MEMBER_ID, full_name: 'Asha Rao', phone: '+919876543210', branch_name: 'Main Branch' }],
      total: 1,
    });
    const rec = await h.queryController.fetchRecipients(ACTOR, { audienceId: CampaignAudienceCode.PENDING_FEES, page: 1, limit: 50 });
    expect(rec.data.recipients[0]?.phone).toBe('••••••3210');
    expect(rec.meta.total).toBe(1);
    expect(mapCampaignRecipientsToRag(rec.data)).toContain('••••••3210');
    expect(mapCampaignRecipientsToRag(rec.data)).not.toContain('987654');
    expect(mapCampaignRecipientsToRag({ recipients: [] })).toContain('No recipients');
  });

  it('handles bad branch UUID 400, foreign branch 404, and safe 500 on DB failure', async () => {
    const h = await createCommCampaignsHarness();
    await expect(
      h.queryController.fetchRecipients(ACTOR, { audienceId: CampaignAudienceCode.ALL_ACTIVE, branchId: 'g1', page: 1, limit: 50 }),
    ).rejects.toThrow(CampaignsInvalidIdException);

    h.readRepo.existsActiveBranch.mockResolvedValueOnce(false);
    await expect(
      h.queryController.fetchRecipients(ACTOR, { audienceId: CampaignAudienceCode.ALL_ACTIVE, branchId: FIXTURE_BRANCH_ID, page: 1, limit: 50 }),
    ).rejects.toThrow(CampaignsBranchNotFoundException);

    h.readRepo.countAudiences.mockRejectedValueOnce(new Error('PG secret'));
    await expect(h.queryController.fetchAudiences(ACTOR)).rejects.toThrow(CampaignsQueryFailedException);
  });

  it('rejects page values exceeding MAX_PAGE and invalid audienceId enum values', async () => {
    const overPage = plainToInstance(CampaignRecipientsQueryDto, { audienceId: CampaignAudienceCode.ALL_ACTIVE, page: CAMPAIGNS_LIMITS.MAX_PAGE + 1, limit: 50 });
    const pageErrors = await validate(overPage);
    expect(pageErrors.some((e) => e.property === 'page' && Boolean(e.constraints?.max))).toBe(true);

    const badAudience = plainToInstance(CampaignRecipientsQueryDto, { audienceId: 'UNKNOWN', page: 1, limit: 50 });
    const audErrors = await validate(badAudience);
    expect(audErrors.some((e) => e.property === 'audienceId' && Boolean(e.constraints?.isEnum))).toBe(true);
  });
});
