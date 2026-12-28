// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.manager_campaigns (Rules 0G, 39A, 39B, 58, 95).
// FLOW: manager-communications/communications-compose -> ManagerCampaignEntity -> TENANT_DB.manager_campaigns.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Outbound manager campaign channel enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum ManagerCampaignChannel {
  WHATSAPP = 'WHATSAPP',
  EMAIL = 'EMAIL',
}

/** Outbound manager campaign target segment enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum ManagerCampaignSegment {
  ALL_ACTIVE = 'ALL_ACTIVE',
  EXPIRING_7_DAYS = 'EXPIRING_7_DAYS',
  EXPIRING_30_DAYS = 'EXPIRING_30_DAYS',
  EXPIRED = 'EXPIRED',
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  CUSTOM = 'CUSTOM',
}

/** Honest lifecycle statuses for manager campaigns (SCHEDULED until live provider confirms delivery). */
export enum ManagerCampaignStatus {
  SENT = 'SENT',
  PARTIAL = 'PARTIAL',
  FAILED = 'FAILED',
  SCHEDULED = 'SCHEDULED',
}

/** Branch-scoped outbound campaign draft/queue owned exclusively by communications-compose. */
@Entity({ name: 'manager_campaigns' })
export class ManagerCampaignEntity extends BaseBranchEntity {
  @Column({ name: 'title', type: 'varchar', length: 120, comment: 'Sanitized campaign display title.' })
  title!: string;

  @Column({
    name: 'channel',
    type: 'enum',
    enum: ManagerCampaignChannel,
    enumName: 'mgr_camp_channel_enum',
    default: ManagerCampaignChannel.WHATSAPP,
    comment: 'Requested delivery channel (WHATSAPP or EMAIL).',
  })
  channel!: ManagerCampaignChannel;

  @Column({
    name: 'segment',
    type: 'enum',
    enum: ManagerCampaignSegment,
    enumName: 'mgr_camp_segment_enum',
    default: ManagerCampaignSegment.ALL_ACTIVE,
    comment: 'Target audience segment code.',
  })
  segment!: ManagerCampaignSegment;

  @Column({ name: 'segment_label', type: 'varchar', length: 120, comment: 'Human-readable audience segment label.' })
  segmentLabel!: string;

  @Column({ name: 'subject', type: 'varchar', length: 160, nullable: true, comment: 'Required non-empty subject for EMAIL channel.' })
  subject!: string | null;

  @Column({ name: 'message', type: 'varchar', length: 2000, comment: 'Sanitized campaign message template body.' })
  message!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ManagerCampaignStatus,
    enumName: 'mgr_camp_status_enum',
    default: ManagerCampaignStatus.SCHEDULED,
    comment: 'SCHEDULED until external messaging provider confirms delivery.',
  })
  status!: ManagerCampaignStatus;

  @Column({ name: 'recipient_count', type: 'integer', default: 0, comment: 'Authoritative recipient count for segment campaigns.' })
  recipientCount!: number;

  @Column({ name: 'sent_count', type: 'integer', default: 0, comment: 'Provider-confirmed sent count (0 while SCHEDULED).' })
  sentCount!: number;

  @Column({ name: 'delivered_count', type: 'integer', default: 0, comment: 'Provider-confirmed delivered count (0 while SCHEDULED).' })
  deliveredCount!: number;

  @Column({ name: 'failed_count', type: 'integer', default: 0, comment: 'Provider-reported failed count.' })
  failedCount!: number;

  @Column({ name: 'sent_by_id', type: 'uuid', nullable: true, comment: 'Logical actor UUID from MASTER_DB JWT (no cross-DB FK, Rule 39B).' })
  sentById!: string | null;

  @Column({ name: 'sent_by_name', type: 'varchar', length: 120, default: 'Manager', comment: 'Actor display label at queue time.' })
  sentByName!: string;

  @Column({ name: 'sent_at', type: 'timestamptz', default: () => 'now()', comment: 'UTC timestamp when campaign was queued.' })
  sentAt!: Date;

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true, comment: 'UTC timestamp scheduled for asynchronous relay.' })
  scheduledAt!: Date | null;
}
