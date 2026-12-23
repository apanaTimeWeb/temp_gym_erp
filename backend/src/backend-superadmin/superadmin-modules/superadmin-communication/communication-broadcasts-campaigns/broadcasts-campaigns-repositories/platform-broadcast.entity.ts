// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_broadcasts (Rules 39A, 58, 95).
// FLOW: communication-broadcasts-campaigns -> PlatformBroadcastEntity -> MASTER_DB.platform_broadcasts.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Delivery channels for platform-wide superadmin broadcasts. */
export enum PlatformBroadcastChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP',
  IN_APP = 'IN_APP',
}

/** Lifecycle statuses for platform broadcasts. */
export enum PlatformBroadcastStatus {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  SENDING = 'SENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

/** Audience presets for platform broadcasts. */
export enum PlatformBroadcastAudience {
  ALL_TENANTS = 'ALL_TENANTS',
  PRO_ONLY = 'PRO_ONLY',
  SUSPENDED_ONLY = 'SUSPENDED_ONLY',
}

/** Platform broadcast campaign header table. */
@Entity({ name: 'platform_broadcasts' })
export class PlatformBroadcastEntity extends BaseMasterEntity {
  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'body', type: 'text' })
  body!: string;

  @Column({
    name: 'channel',
    type: 'enum',
    enum: PlatformBroadcastChannel,
    enumName: 'plat_bcast_channel_enum',
  })
  channel!: PlatformBroadcastChannel;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformBroadcastStatus,
    enumName: 'plat_bcast_status_enum',
    default: PlatformBroadcastStatus.DRAFT,
  })
  status!: PlatformBroadcastStatus;

  @Column({
    name: 'audience',
    type: 'enum',
    enum: PlatformBroadcastAudience,
    enumName: 'plat_bcast_audience_enum',
    default: PlatformBroadcastAudience.ALL_TENANTS,
  })
  audience!: PlatformBroadcastAudience;

  @Column({ name: 'target_gym_ids', type: 'jsonb', default: () => `'[]'::jsonb` })
  targetGymIds!: string[];

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt!: Date | null;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt!: Date | null;
}
