// RESPONSIBILITY: Internal raw row and canonical response types for communication-whatsapp-campaigns.
// FLOW: Repos -> Mappers -> QueryService -> QueryController.

import type { CampaignAudienceCode } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';
import type { CampaignTemplateType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/campaign-template.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface RawCampaignTemplateRow {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly template_type: CampaignTemplateType;
  readonly branch_id: string | null;
  readonly sort_order: number;
}

export interface RawCampaignRecipientRow {
  readonly id: string;
  readonly full_name: string;
  readonly phone: string;
  readonly branch_name: string;
}

export interface RawAudienceCountsRow {
  readonly pending_fees: number;
  readonly expiring_soon: number;
  readonly all_active: number;
}

export interface CampaignAudienceDto {
  readonly id: CampaignAudienceCode;
  readonly name: string;
  readonly description: string;
  readonly memberCount: number;
}

export interface CampaignTemplateDto {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly type: CampaignTemplateType;
  readonly branchId: string | null;
  readonly sortOrder: number;
}

export interface CampaignRecipientDto {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly branchName: string;
}

export type CampaignAudiencesResult = {
  readonly success: true;
  readonly message: string;
  readonly data: CampaignAudienceDto[];
  readonly requestId: string;
};

export type CampaignTemplatesResult = {
  readonly success: true;
  readonly message: string;
  readonly data: CampaignTemplateDto[];
  readonly requestId: string;
};

export type CampaignRecipientsPayload = {
  readonly recipients: CampaignRecipientDto[];
};

export type CampaignRecipientsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: CampaignRecipientsPayload;
  readonly meta: PaginationMeta;
  readonly requestId: string;
};
