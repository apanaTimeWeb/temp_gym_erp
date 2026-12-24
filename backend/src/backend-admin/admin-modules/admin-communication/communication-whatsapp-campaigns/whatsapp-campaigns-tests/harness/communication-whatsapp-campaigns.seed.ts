// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.campaign_templates (Rule 100).
// FLOW: Disposable PG verifier -> seedCampaignTemplateFixture().

import { CampaignTemplateType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/campaign-template.entity';

import type { EntityManager } from 'typeorm';

export interface SeedCampaignTemplateInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId?: string | null;
  readonly title: string;
  readonly body: string;
  readonly templateType?: CampaignTemplateType;
  readonly isActive?: boolean;
  readonly sortOrder?: number;
}

/** Inserts or keeps existing campaign template row idempotently by primary key `id`. */
export async function seedCampaignTemplateFixture(manager: EntityManager, input: SeedCampaignTemplateInput): Promise<string> {
  await manager.query(
    `INSERT INTO "campaign_templates" (
       "id","gym_id","branch_id","title","body","template_type","is_active","sort_order"
     ) VALUES ($1::uuid,$2::uuid,$3::uuid,$4,$5,$6::"campaign_template_type_enum",$7::boolean,$8::int)
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId ?? null,
      input.title,
      input.body,
      input.templateType ?? CampaignTemplateType.CUSTOM,
      input.isActive ?? true,
      input.sortOrder ?? 0,
    ],
  );
  return input.id;
}
