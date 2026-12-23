// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_broadcast_deliveries (Rules 39A, 58, 95, 115).
// FLOW: communication-broadcasts-campaigns -> PlatformBroadcastDeliveryEntity -> MASTER_DB.platform_broadcast_deliveries.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import { PlatformBroadcastDeliveryStatus } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.enums';

export { PlatformBroadcastDeliveryStatus };

/** Per-gym delivery receipt rows linked to platform_broadcasts and platform_gyms. */
@Entity({ name: 'platform_broadcast_deliveries' })
export class PlatformBroadcastDeliveryEntity extends BaseMasterEntity {
  @Column({ name: 'broadcast_id', type: 'uuid', comment: 'FK to platform_broadcasts.id' })
  broadcastId!: string;

  @Column({ name: 'gym_id', type: 'uuid', comment: 'FK to platform_gyms.id' })
  gymId!: string;

  @Column({
    name: 'delivery_status',
    type: 'enum',
    enum: PlatformBroadcastDeliveryStatus,
    enumName: 'plat_bcast_del_status_enum',
    default: PlatformBroadcastDeliveryStatus.PENDING,
    comment: 'Honest receipt state; stays PENDING until worker confirms delivery',
  })
  deliveryStatus!: PlatformBroadcastDeliveryStatus;

  @Column({
    name: 'sent_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC delivery timestamp set only after confirmed dispatch',
  })
  sentAt!: Date | null;

  @Column({
    name: 'error_summary',
    type: 'varchar',
    length: 300,
    nullable: true,
    comment: 'Sanitized delivery failure summary when status is FAILED',
  })
  errorSummary!: string | null;
}
