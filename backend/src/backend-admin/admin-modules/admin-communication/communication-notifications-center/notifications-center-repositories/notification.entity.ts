// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.notifications with Rule 111 soft-delete (Rules 0G, 39A, 58, 111).
// FLOW: admin-communication/communication-notifications-center -> NotificationEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Per-recipient tenant notification inbox table (logical recipient_user_id -> MASTER_DB.users.id). */
@Entity({ name: 'notifications' })
export class NotificationEntity extends BaseTenantEntity {
  @Column({ name: 'recipient_user_id', type: 'uuid' })
  recipientUserId!: string;

  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'body', type: 'varchar', length: 1000 })
  body!: string;

  @Column({ name: 'read_at', type: 'timestamptz', nullable: true })
  readAt!: Date | null;
}
