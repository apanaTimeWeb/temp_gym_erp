// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.campaigns (Rules 0G, 39A, 58, 95).
// FLOW: admin-communication/communication-whatsapp-campaigns -> CampaignEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Outbound campaign channel enum. */
export enum CampaignChannel {
  WHATSAPP = 'WHATSAPP',
  SMS = 'SMS',
  EMAIL = 'EMAIL',
}

/** Outbound campaign lifecycle statuses. */
export enum CampaignStatus {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  SENDING = 'SENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/** Branch-scoped outbound marketing/reminder campaign header. */
@Entity({ name: 'campaigns' })
export class CampaignEntity extends BaseBranchEntity {
  @Column({ name: 'template_id', type: 'uuid', nullable: true })
  templateId!: string | null;

  @Column({ name: 'name', type: 'varchar', length: 140 })
  name!: string;

  @Column({ name: 'audience_code', type: 'varchar', length: 32, nullable: true })
  audienceCode!: string | null;

  @Column({
    name: 'channel',
    type: 'enum',
    enum: CampaignChannel,
    enumName: 'campaigns_channel_enum',
    default: CampaignChannel.WHATSAPP,
  })
  channel!: CampaignChannel;

  @Column({
    name: 'status',
    type: 'enum',
    enum: CampaignStatus,
    enumName: 'campaigns_status_enum',
    default: CampaignStatus.DRAFT,
  })
  status!: CampaignStatus;

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt!: Date | null;
}
