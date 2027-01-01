// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.campaign_recipients (Rules 0G, 39A, 58, 95).
// FLOW: admin-communication/communication-whatsapp-campaigns -> CampaignRecipientEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Per-recipient campaign delivery outcome status. */
export enum CampaignDeliveryStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}

/** Tracks per-member delivery outcome inside a branch campaign. */
@Entity({ name: 'campaign_recipients' })
export class CampaignRecipientEntity extends BaseBranchEntity {
  @Column({ name: 'campaign_id', type: 'uuid' })
  campaignId!: string;

  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({
    name: 'delivery_status',
    type: 'enum',
    enum: CampaignDeliveryStatus,
    enumName: 'camp_recip_delivery_status_enum',
    default: CampaignDeliveryStatus.PENDING,
  })
  deliveryStatus!: CampaignDeliveryStatus;

  @Column({ name: 'provider_message_id', type: 'varchar', length: 120, nullable: true })
  providerMessageId!: string | null;

  @Column({ name: 'error_code', type: 'varchar', length: 64, nullable: true })
  errorCode!: string | null;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt!: Date | null;
}
