// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.support_tickets (Rules 0G, 39A, 39B, 58, 95).
// FLOW: manager-help-support/support-tickets -> SupportTicketEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Branch help-support ticket priority enum (4-way parity with DB enum and frontend values). */
export enum BranchSupportPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

/** Branch help-support ticket status enum (4-way parity with DB enum and frontend values). */
export enum BranchSupportStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** Embedded conversation thread entry stored in TENANT_DB.support_tickets.messages jsonb. */
export interface SupportTicketMessageRecord {
  readonly id: string;
  readonly senderRole: 'MANAGER' | 'ADMIN' | 'SUPERADMIN';
  readonly senderName: string;
  readonly message: string;
  readonly sentAt: string;
  readonly attachments?: string[];
}

/** Branch-scoped help & support ticket entity inside TENANT_DB. */
@Entity({ name: 'support_tickets' })
export class SupportTicketEntity extends BaseBranchEntity {
  @Column({
    name: 'ticket_number',
    type: 'varchar',
    length: 32,
    default: '',
    comment: 'Human-readable gym-unique ticket reference code (e.g. TICK-A1B2C3D4).',
  })
  ticketNumber!: string;

  @Column({
    name: 'category',
    type: 'varchar',
    length: 64,
    default: 'General Inquiry',
    comment: 'Support ticket category label aligned with frontend TICKET_CATEGORIES.',
  })
  category!: string;

  @Column({
    name: 'subject',
    type: 'varchar',
    length: 200,
    comment: 'Concise support request subject line (5..120 chars via DTO).',
  })
  subject!: string;

  @Column({
    name: 'body',
    type: 'text',
    nullable: true,
    comment: 'Initial support request description (maps to wire field description).',
  })
  body!: string | null;

  @Column({
    name: 'priority',
    type: 'enum',
    enum: BranchSupportPriority,
    enumName: 'support_tkt_priority_enum',
    default: BranchSupportPriority.MEDIUM,
    comment: 'Urgency priority enum (LOW, MEDIUM, HIGH, URGENT).',
  })
  priority!: BranchSupportPriority;

  @Column({
    name: 'status',
    type: 'enum',
    enum: BranchSupportStatus,
    enumName: 'support_tkt_status_enum',
    default: BranchSupportStatus.OPEN,
    comment: 'Ticket workflow status enum (OPEN, IN_PROGRESS, RESOLVED, CLOSED).',
  })
  status!: BranchSupportStatus;

  @Column({
    name: 'messages',
    type: 'jsonb',
    default: () => `'[]'::jsonb`,
    comment: 'Ordered conversation thread messages between Manager and Admin/Superadmin.',
  })
  messages!: SupportTicketMessageRecord[];

  @Column({
    name: 'created_by_id',
    type: 'uuid',
    nullable: true,
    comment: 'Logical actor UUID from MASTER_DB JWT who raised the ticket (no cross-DB FK, Rule 39B).',
  })
  createdById!: string | null;

  @Column({
    name: 'resolved_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp when the support ticket moved to RESOLVED or CLOSED.',
  })
  resolvedAt!: Date | null;
}
