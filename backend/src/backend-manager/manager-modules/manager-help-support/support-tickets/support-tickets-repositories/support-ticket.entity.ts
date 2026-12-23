// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.support_tickets (Rules 0G, 39A, 58, 95).
// FLOW: manager-help-support/support-tickets -> SupportTicketEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Branch help-support ticket priority enum. */
export enum BranchSupportPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

/** Branch help-support ticket status enum. */
export enum BranchSupportStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** Branch-scoped help & support ticket entity inside TENANT_DB. */
@Entity({ name: 'support_tickets' })
export class SupportTicketEntity extends BaseBranchEntity {
  @Column({ name: 'subject', type: 'varchar', length: 200 })
  subject!: string;

  @Column({ name: 'body', type: 'text', nullable: true })
  body!: string | null;

  @Column({
    name: 'priority',
    type: 'enum',
    enum: BranchSupportPriority,
    enumName: 'support_tkt_priority_enum',
    default: BranchSupportPriority.MEDIUM,
  })
  priority!: BranchSupportPriority;

  @Column({
    name: 'status',
    type: 'enum',
    enum: BranchSupportStatus,
    enumName: 'support_tkt_status_enum',
    default: BranchSupportStatus.OPEN,
  })
  status!: BranchSupportStatus;
}
