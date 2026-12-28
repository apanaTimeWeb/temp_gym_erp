// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.win_back_outreach (Rules 0G, 39A, 39B, 58, 95).
// FLOW: manager-communications/communications-churn-recovery -> WinBackOutreachEntity -> TENANT_DB.win_back_outreach.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Outbound win-back outreach channel enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum WinBackChannel {
  WHATSAPP = 'WHATSAPP',
  EMAIL = 'EMAIL',
}

/** Outbound win-back template tier enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum WinBackTemplateTier {
  SEVEN_DAYS = 'SEVEN_DAYS',
  THIRTY_DAYS = 'THIRTY_DAYS',
  NINETY_DAYS = 'NINETY_DAYS',
  CUSTOM = 'CUSTOM',
}

/** Honest lifecycle status for win-back outreach records (zero fake provider delivery receipts). */
export enum WinBackOutreachStatus {
  SENT = 'SENT',
  PARTIAL = 'PARTIAL',
  FAILED = 'FAILED',
  SCHEDULED = 'SCHEDULED',
}

/** Branch-scoped win-back outreach record owned exclusively by communications-churn-recovery. */
@Entity({ name: 'win_back_outreach' })
export class WinBackOutreachEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid', comment: 'Same-DB FK to TENANT_DB.members(id).' })
  memberId!: string;

  @Column({ name: 'member_name', type: 'varchar', length: 120, comment: 'Snapshot of verified DB members.full_name at queue time.' })
  memberName!: string;

  @Column({
    name: 'channel',
    type: 'enum',
    enum: WinBackChannel,
    enumName: 'win_back_channel_enum',
    default: WinBackChannel.WHATSAPP,
    comment: 'Requested delivery channel (WHATSAPP or EMAIL).',
  })
  channel!: WinBackChannel;

  @Column({
    name: 'template_tier',
    type: 'enum',
    enum: WinBackTemplateTier,
    enumName: 'win_back_tier_enum',
    default: WinBackTemplateTier.CUSTOM,
    comment: 'Selected win-back recovery tier template.',
  })
  templateTier!: WinBackTemplateTier;

  @Column({ name: 'subject', type: 'varchar', length: 160, nullable: true, comment: 'Required for EMAIL channel (>= 3 chars).' })
  subject!: string | null;

  @Column({ name: 'message', type: 'varchar', length: 2000, comment: 'Sanitized win-back outreach message body.' })
  message!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: WinBackOutreachStatus,
    enumName: 'win_back_status_enum',
    default: WinBackOutreachStatus.SCHEDULED,
    comment: 'SCHEDULED until external messaging provider confirms delivery.',
  })
  status!: WinBackOutreachStatus;

  @Column({ name: 'sent_by_id', type: 'uuid', nullable: true, comment: 'Logical actor UUID from MASTER_DB JWT (no cross-DB FK, Rule 39B).' })
  sentById!: string | null;

  @Column({ name: 'sent_by_name', type: 'varchar', length: 120, default: 'Manager', comment: 'Actor display label at queue time.' })
  sentByName!: string;

  @Column({ name: 'recipient_count', type: 'integer', default: 1, comment: 'Number of targeted recipients (always 1 for single win-back).' })
  recipientCount!: number;

  @Column({ name: 'sent_count', type: 'integer', default: 0, comment: 'Provider-confirmed sent count (0 while SCHEDULED).' })
  sentCount!: number;

  @Column({ name: 'delivered_count', type: 'integer', default: 0, comment: 'Provider-confirmed delivered count (0 while SCHEDULED).' })
  deliveredCount!: number;

  @Column({ name: 'failed_count', type: 'integer', default: 0, comment: 'Provider-reported failed count.' })
  failedCount!: number;

  @Column({ name: 'sent_at', type: 'timestamptz', default: () => 'now()', comment: 'UTC timestamp when outreach was queued.' })
  sentAt!: Date;

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true, comment: 'UTC timestamp scheduled for asynchronous relay.' })
  scheduledAt!: Date | null;
}
