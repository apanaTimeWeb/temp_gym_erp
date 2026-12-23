// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_notifications with soft-delete (Rules 39A, 58, 111).
// FLOW: communication-notifications -> PlatformNotificationEntity -> MASTER_DB.platform_notifications.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Per-user platform notification inbox table supporting read/delete semantics (Rule 111). */
@Entity({ name: 'platform_notifications' })
export class PlatformNotificationEntity extends BaseMasterEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'body', type: 'varchar', length: 1000 })
  body!: string;

  @Column({ name: 'read_at', type: 'timestamptz', nullable: true })
  readAt!: Date | null;
}
