// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_broadcasts (Rules 39A, 58, 95, 115).
// FLOW: communication-broadcasts-campaigns -> PlatformBroadcastEntity -> MASTER_DB.platform_broadcasts.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import {
  PlatformBroadcastAudience,
  PlatformBroadcastChannel,
  PlatformBroadcastStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.enums';

export { PlatformBroadcastAudience, PlatformBroadcastChannel, PlatformBroadcastStatus };

/** Platform broadcast campaign header table in MASTER_DB. */
@Entity({ name: 'platform_broadcasts' })
export class PlatformBroadcastEntity extends BaseMasterEntity {
  @Column({
    name: 'title',
    type: 'varchar',
    length: 160,
    comment: 'Campaign headline shown to gyms',
  })
  title!: string;

  @Column({ name: 'body', type: 'text', comment: 'Plain-text announcement body' })
  body!: string;

  @Column({
    name: 'channel',
    type: 'enum',
    enum: PlatformBroadcastChannel,
    enumName: 'plat_bcast_channel_enum',
    comment: 'Primary dispatch channel (EMAIL, SMS, WHATSAPP, IN_APP)',
  })
  channel!: PlatformBroadcastChannel;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformBroadcastStatus,
    enumName: 'plat_bcast_status_enum',
    default: PlatformBroadcastStatus.DRAFT,
    comment: 'Lifecycle status matching plat_bcast_status_enum',
  })
  status!: PlatformBroadcastStatus;

  @Column({
    name: 'audience',
    type: 'enum',
    enum: PlatformBroadcastAudience,
    enumName: 'plat_bcast_audience_enum',
    default: PlatformBroadcastAudience.ALL_TENANTS,
    comment: 'Audience segment preset matching FE BroadcastAudienceSchema',
  })
  audience!: PlatformBroadcastAudience;

  @Column({
    name: 'target_gym_ids',
    type: 'jsonb',
    default: () => `'[]'::jsonb`,
    comment: 'Explicit platform_gyms UUID array; empty array targets all active gyms',
  })
  targetGymIds!: string[];

  @Column({
    name: 'scheduled_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC scheduled dispatch timestamp when status is SCHEDULED',
  })
  scheduledAt!: Date | null;

  @Column({
    name: 'sent_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp when campaign entered SENT dispatch state',
  })
  sentAt!: Date | null;
}
