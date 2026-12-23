// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_broadcast_deliveries (Rules 39A, 58, 95).
// FLOW: communication-broadcasts-campaigns -> PlatformBroadcastDeliveryEntity.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Per-tenant broadcast delivery outcome statuses. */
export enum PlatformBroadcastDeliveryStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}

/** Per-gym delivery receipt rows linked to platform_broadcasts and platform_gyms. */
@Entity({ name: 'platform_broadcast_deliveries' })
export class PlatformBroadcastDeliveryEntity extends BaseMasterEntity {
  @Column({ name: 'broadcast_id', type: 'uuid' })
  broadcastId!: string;

  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({
    name: 'delivery_status',
    type: 'enum',
    enum: PlatformBroadcastDeliveryStatus,
    enumName: 'plat_bcast_del_status_enum',
    default: PlatformBroadcastDeliveryStatus.PENDING,
  })
  deliveryStatus!: PlatformBroadcastDeliveryStatus;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt!: Date | null;

  @Column({ name: 'error_summary', type: 'varchar', length: 300, nullable: true })
  errorSummary!: string | null;
}
