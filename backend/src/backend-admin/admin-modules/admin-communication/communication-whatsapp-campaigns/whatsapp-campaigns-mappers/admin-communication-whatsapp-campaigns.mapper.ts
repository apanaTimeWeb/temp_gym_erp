// RESPONSIBILITY: Pure mappers projecting audience counts, templates, and PII-masked recipient rows (Rule 35).
// FLOW: QueryService -> mapAudiences() / mapTemplateRow() / mapRecipientRow().

import {
  CAMPAIGN_AUDIENCE_DEFINITIONS,
  CampaignAudienceCode,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';

import type {
  CampaignAudienceDto,
  CampaignRecipientDto,
  CampaignTemplateDto,
  RawAudienceCountsRow,
  RawCampaignRecipientRow,
  RawCampaignTemplateRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-types/admin-communication-whatsapp-campaigns.types';

/** Masks member phone number keeping strictly last 4 digits visible (Rule 35). */
export function maskPhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 4) return '••••••';
  return `••••••${digits.slice(-4)}`;
}

export function mapAudiences(counts: RawAudienceCountsRow | undefined): CampaignAudienceDto[] {
  const countMap: Record<CampaignAudienceCode, number> = {
    [CampaignAudienceCode.PENDING_FEES]: Number(counts?.pending_fees ?? 0),
    [CampaignAudienceCode.EXPIRING_SOON]: Number(counts?.expiring_soon ?? 0),
    [CampaignAudienceCode.ALL_ACTIVE]: Number(counts?.all_active ?? 0),
  };
  return CAMPAIGN_AUDIENCE_DEFINITIONS.map((def) => ({
    id: def.id,
    name: def.name,
    description: def.description,
    memberCount: countMap[def.id],
  }));
}

export function mapTemplateRow(row: RawCampaignTemplateRow): CampaignTemplateDto {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    type: row.template_type,
    branchId: row.branch_id,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

export function mapRecipientRow(row: RawCampaignRecipientRow): CampaignRecipientDto {
  return {
    id: row.id,
    name: row.full_name,
    phone: maskPhoneNumber(row.phone),
    branchName: row.branch_name,
  };
}
