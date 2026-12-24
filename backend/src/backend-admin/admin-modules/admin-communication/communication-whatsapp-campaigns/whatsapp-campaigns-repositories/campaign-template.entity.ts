// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.campaign_templates (Rules 0G, 39A, 58, 95).
// FLOW: admin-communication/communication-whatsapp-campaigns -> CampaignTemplateEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Message template categories aligned with AdminCommunicationWhatsAppCampaignsManagementSchemas. */
export enum CampaignTemplateType {
  FEE_REMINDER = 'FEE_REMINDER',
  OVERDUE = 'OVERDUE',
  RENEWAL = 'RENEWAL',
  CUSTOM = 'CUSTOM',
}

/** Reusable WhatsApp/SMS/email campaign message template. */
@Entity({ name: 'campaign_templates' })
export class CampaignTemplateEntity extends BaseTenantEntity {
  @Column({ name: 'title', type: 'varchar', length: 120 })
  title!: string;

  @Column({ name: 'body', type: 'text' })
  body!: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder!: number;

  @Column({
    name: 'template_type',
    type: 'enum',
    enum: CampaignTemplateType,
    enumName: 'campaign_template_type_enum',
    default: CampaignTemplateType.CUSTOM,
  })
  templateType!: CampaignTemplateType;
}
