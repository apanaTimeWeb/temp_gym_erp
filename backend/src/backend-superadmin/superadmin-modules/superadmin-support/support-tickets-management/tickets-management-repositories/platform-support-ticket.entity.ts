// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_support_tickets (Rules 39A, 58, 95, 115).
// FLOW: support-tickets-management -> PlatformSupportTicketEntity (read-only joins by Units 08 & 19).

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import {
  PlatformSupportPriority,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';

/** Central platform support ticket table linked to platform_gyms and users. */
@Entity({ name: 'platform_support_tickets' })
export class PlatformSupportTicketEntity extends BaseMasterEntity {
  @Column({
    name: 'gym_id',
    type: 'uuid',
    comment: 'Owning gym UUID (FK_plat_tickets_gyms_gym_id).',
  })
  gymId!: string;

  @Column({ name: 'subject', type: 'varchar', length: 200, comment: 'Short ticket subject line.' })
  subject!: string;

  @Column({ name: 'description', type: 'text', nullable: true, comment: 'Full issue description.' })
  description!: string | null;

  @Column({
    name: 'priority',
    type: 'enum',
    enum: PlatformSupportPriority,
    enumName: 'plat_tkt_priority_enum',
    default: PlatformSupportPriority.MEDIUM,
    comment: 'Ticket priority tier: LOW, NORMAL, MEDIUM, HIGH, URGENT, CRITICAL.',
  })
  priority!: PlatformSupportPriority;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformSupportStatus,
    enumName: 'plat_tkt_status_enum',
    default: PlatformSupportStatus.OPEN,
    comment: 'Ticket lifecycle status: OPEN, IN_PROGRESS, WAITING, RESOLVED, CLOSED.',
  })
  status!: PlatformSupportStatus;

  @Column({
    name: 'assigned_user_id',
    type: 'uuid',
    nullable: true,
    comment: 'Assigned Superadmin team user UUID (FK_plat_tickets_users_user_id).',
  })
  assignedUserId!: string | null;

  @Column({
    name: 'resolved_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC resolution timestamp.',
  })
  resolvedAt!: Date | null;

  @Column({
    name: 'reporter_email',
    type: 'varchar',
    length: 254,
    nullable: true,
    comment: 'Optional reporter contact email.',
  })
  reporterEmail!: string | null;

  @Column({
    name: 'sla_deadline_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'Optional SLA target timestamp.',
  })
  slaDeadlineAt!: Date | null;

  @Column({
    name: 'first_response_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'Timestamp of first public Superadmin reply.',
  })
  firstResponseAt!: Date | null;

  @Column({
    name: 'resolution_time_minutes',
    type: 'int',
    nullable: true,
    comment: 'Elapsed minutes from creation to resolution.',
  })
  resolutionTimeMinutes!: number | null;

  @Column({
    name: 'attachments_json',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    comment: 'Array of attachment URLs/keys.',
  })
  attachmentsJson!: string[];
}
