// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.inquiries (Rules 0G, 39A, 58, 71, 95, 115).
// FLOW: manager-inquiries-crm/inquiries-pipeline -> InquiryEntity (branch-scoped CRM lead & conversion record).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Walk-in / CRM lead inquiry pipeline statuses (4-way parity with DB enum and frontend constants). */
export enum InquiryStatus {
  NEW = 'NEW',
  FOLLOW_UP = 'FOLLOW_UP',
  CONTACTED = 'CONTACTED',
  TRIAL_BOOKED = 'TRIAL_BOOKED',
  CONVERTED = 'CONVERTED',
  LOST = 'LOST',
}

/** Opaque immutable follow-up note log entry persisted as JSONB array. */
export interface InquiryFollowUpLogEntry {
  readonly date: string;
  readonly note: string;
}

/**
 * Branch-scoped CRM walk-in inquiry record owned by manager-inquiries-crm/inquiries-pipeline.
 * AI Notes: Never expose internal gymId/branchId directly in response DTOs unless explicitly contracted (Rule 0G).
 */
@Entity({ name: 'inquiries' })
export class InquiryEntity extends BaseBranchEntity {
  @Column({
    name: 'plan_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional logical/same-DB reference to TENANT_DB.membership_plans.id.',
  })
  planId!: string | null;

  @Column({
    name: 'converted_member_id',
    type: 'uuid',
    nullable: true,
    comment: 'Same-DB FK to members.id populated atomically when inquiry converts to a member.',
  })
  convertedMemberId!: string | null;

  @Column({
    name: 'full_name',
    type: 'varchar',
    length: 120,
    comment: 'Lead full display name (mapped to wire field `name`).',
  })
  fullName!: string;

  @Column({
    name: 'phone',
    type: 'varchar',
    length: 20,
    comment: 'Normalized lead contact phone number.',
  })
  phone!: string;

  @Column({
    name: 'email',
    type: 'varchar',
    length: 254,
    nullable: true,
    comment: 'Optional lowercase-normalized lead email address (RFC 5321 ceiling).',
  })
  email!: string | null;

  @Column({
    name: 'interest',
    type: 'varchar',
    length: 120,
    default: '',
    comment: 'Requested program or membership interest label displayed in pipeline views.',
  })
  interest!: string;

  @Column({
    name: 'source',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: 'Acquisition channel label (e.g., Walk-in, Website, Referral, Instagram).',
  })
  source!: string | null;

  @Column({
    name: 'notes',
    type: 'varchar',
    length: 2000,
    nullable: true,
    comment: 'Sanitized manager notes for the inquiry (max 2000 chars matching frontend Zod schema).',
  })
  notes!: string | null;

  @Column({
    name: 'follow_up_date',
    type: 'date',
    nullable: true,
    comment: 'Date-only next follow-up date (YYYY-MM-DD in tenant business timezone).',
  })
  followUpDate!: string | null;

  @Column({
    name: 'follow_up_logs',
    type: 'jsonb',
    default: () => `'[]'::jsonb`,
    comment: 'Ordered list of timestamped follow-up call/message notes ({ date, note }).',
  })
  followUpLogs!: InquiryFollowUpLogEntry[];

  @Column({
    name: 'status',
    type: 'enum',
    enum: InquiryStatus,
    enumName: 'inquiries_status_enum',
    default: InquiryStatus.NEW,
    comment: 'Pipeline stage enum matching DB inquiries_status_enum and frontend filter values.',
  })
  status!: InquiryStatus;
}
