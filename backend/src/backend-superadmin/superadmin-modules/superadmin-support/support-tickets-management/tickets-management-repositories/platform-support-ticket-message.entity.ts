// RESPONSIBILITY: Owns immutable append-only TypeORM entity for MASTER_DB.platform_support_ticket_messages (Rules 39A, 58, 115).
// FLOW: support-tickets-management -> PlatformSupportTicketMessageEntity (FK to platform_support_tickets).

import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Immutable conversation message / internal note row linked to one support ticket. */
@Entity({ name: 'platform_support_ticket_messages' })
export class PlatformSupportTicketMessageEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({
    name: 'ticket_id',
    type: 'uuid',
    comment: 'Parent ticket UUID (FK_plat_tkt_msgs_ticket_id).',
  })
  ticketId!: string;

  @Column({ name: 'sender_id', type: 'uuid', nullable: true, comment: 'Logical sender user UUID.' })
  senderId!: string | null;

  @Column({
    name: 'sender_name',
    type: 'varchar',
    length: 120,
    comment: 'Display name captured at send time.',
  })
  senderName!: string;

  @Column({
    name: 'sender_role',
    type: 'varchar',
    length: 20,
    comment: 'Sender role: TENANT, SUPERADMIN, SYSTEM, ADMIN, or MANAGER.',
  })
  senderRole!: string;

  @Column({ name: 'content', type: 'text', comment: 'Sanitized message body.' })
  content!: string;

  @Column({
    name: 'is_internal_note',
    type: 'boolean',
    default: false,
    comment: 'True when visible only to Superadmin team.',
  })
  isInternalNote!: boolean;

  @Column({
    name: 'attachments_json',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    comment: 'Array of attachment URLs/keys.',
  })
  attachmentsJson!: string[];
}
