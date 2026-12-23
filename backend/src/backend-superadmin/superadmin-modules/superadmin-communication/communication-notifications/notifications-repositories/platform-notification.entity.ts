// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_notifications with soft-delete (Rules 39A, 58, 95, 111, 115).
// FLOW: communication-notifications -> PlatformNotificationEntity -> MASTER_DB.platform_notifications.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import { PlatformNotificationType } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-constants/superadmin-notifications.enums';

export { PlatformNotificationType };

/** Per-user platform notification inbox table supporting read/delete semantics (Rule 111). */
@Entity({ name: 'platform_notifications' })
export class PlatformNotificationEntity extends BaseMasterEntity {
  @Column({ name: 'user_id', type: 'uuid', comment: 'FK to users.id owning this notification' })
  userId!: string;

  @Column({ name: 'title', type: 'varchar', length: 160, comment: 'Short alert headline' })
  title!: string;

  @Column({ name: 'body', type: 'varchar', length: 1000, comment: 'Plain-text notification body' })
  body!: string;

  @Column({
    name: 'type',
    type: 'enum',
    enum: PlatformNotificationType,
    enumName: 'plat_notif_type_enum',
    default: PlatformNotificationType.INFO,
    comment: 'Severity level (INFO, WARNING, CRITICAL)',
  })
  type!: PlatformNotificationType;

  @Column({
    name: 'read_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp when recipient marked notification read (NULL = unread)',
  })
  readAt!: Date | null;
}
