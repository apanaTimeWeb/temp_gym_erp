// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_support_tickets (Rules 39A, 58, 95).
// FLOW: support-tickets-management -> PlatformSupportTicketEntity -> MASTER_DB.platform_support_tickets.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Priority tiers for platform support tickets. */
export enum PlatformSupportPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

/** Workflow statuses for platform support tickets. */
export enum PlatformSupportStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  WAITING = 'WAITING',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** Central platform support ticket table linked to platform_gyms. */
@Entity({ name: 'platform_support_tickets' })
export class PlatformSupportTicketEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'subject', type: 'varchar', length: 200 })
  subject!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description!: string | null;

  @Column({
    name: 'priority',
    type: 'enum',
    enum: PlatformSupportPriority,
    enumName: 'plat_tkt_priority_enum',
    default: PlatformSupportPriority.MEDIUM,
  })
  priority!: PlatformSupportPriority;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformSupportStatus,
    enumName: 'plat_tkt_status_enum',
    default: PlatformSupportStatus.OPEN,
  })
  status!: PlatformSupportStatus;

  @Column({ name: 'assigned_user_id', type: 'uuid', nullable: true })
  assignedUserId!: string | null;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt!: Date | null;
}
