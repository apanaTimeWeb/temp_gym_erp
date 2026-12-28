// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.pt_assignments (Rules 0G, 39A, 58, 72, 95, 109).
// FLOW: manager-schedule-personal-training/pt-assignments -> PtAssignmentEntity (single owner for TENANT_DB.pt_assignments).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Personal-training assignment lifecycle statuses (Rule 95). */
export enum PtAssignmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

/** Personal-training payment statuses matching FE `PT_PAYMENT_STATUS_VALUES`. */
export enum PtPaymentStatus {
  PAID = 'PAID',
  PARTIAL = 'PARTIAL',
  PENDING = 'PENDING',
}

/** Assigns a member to a trainer under a PT package with session & minor-unit payment tracking. */
@Entity({ name: 'pt_assignments' })
export class PtAssignmentEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid', comment: 'FK ref to TENANT_DB.members.id.' })
  memberId!: string;

  @Column({ name: 'trainer_staff_id', type: 'uuid', comment: 'FK ref to TENANT_DB.staff.id.' })
  trainerStaffId!: string;

  @Column({ name: 'package_id', type: 'uuid', comment: 'FK ref to TENANT_DB.pt_packages.id.' })
  packageId!: string;

  @Column({ name: 'total_sessions', type: 'integer', default: 0, comment: 'Snapshot of total package sessions at assignment time.' })
  totalSessions!: number;

  @Column({ name: 'completed_sessions', type: 'integer', default: 0, comment: 'Number of completed PT sessions.' })
  completedSessions!: number;

  @Column({ name: 'remaining_sessions', type: 'integer', default: 0, comment: 'Remaining PT sessions (>= 0).' })
  remainingSessions!: number;

  @Column({ name: 'start_date', type: 'date', nullable: true, comment: 'Assignment start date (YYYY-MM-DD).' })
  startDate!: string | null;

  @Column({ name: 'end_date', type: 'date', nullable: true, comment: 'Derived package expiry date (YYYY-MM-DD).' })
  endDate!: string | null;

  @Column({ name: 'next_session_date', type: 'date', nullable: true, comment: 'Optional next scheduled session date (YYYY-MM-DD).' })
  nextSessionDate!: string | null;

  @Column({
    name: 'payment_status',
    type: 'enum',
    enum: PtPaymentStatus,
    enumName: 'pt_assignments_payment_status_enum',
    default: PtPaymentStatus.PENDING,
    comment: 'PT payment settlement status (PAID, PARTIAL, PENDING).',
  })
  paymentStatus!: PtPaymentStatus;

  @Column({ name: 'amount_paid_minor', type: 'integer', default: 0, comment: 'Amount paid so far in integer minor units.' })
  amountPaidMinor!: number;

  @Column({ name: 'price_minor', type: 'integer', default: 0, comment: 'Authoritative package price in integer minor units.' })
  priceMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO-4217 uppercase 3-letter currency code.' })
  currency!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PtAssignmentStatus,
    enumName: 'pt_assignments_status_enum',
    default: PtAssignmentStatus.ACTIVE,
    comment: 'Assignment lifecycle status.',
  })
  status!: PtAssignmentStatus;

  @Column({ name: 'created_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who created the assignment.' })
  createdById!: string | null;

  @Column({ name: 'updated_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who last updated the assignment.' })
  updatedById!: string | null;
}
