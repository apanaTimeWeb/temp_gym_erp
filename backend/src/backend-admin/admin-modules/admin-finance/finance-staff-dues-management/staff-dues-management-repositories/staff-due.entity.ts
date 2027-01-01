// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.staff_dues (Rules 0G, 39A, 58, 72, 95, 109, 118).
// FLOW: admin-finance/finance-staff-dues-management -> StaffDueEntity (DB CHECK settled_minor <= due_minor).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical staff dues settlement status enum (Rule 95). */
export enum StaffDueStatus {
  OPEN = 'OPEN',
  PARTIAL = 'PARTIAL',
  SETTLED = 'SETTLED',
}

/** Canonical individual staff due payment modes (Rule 118). */
export enum StaffDuePaymentMode {
  CASH = 'CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
  UPI = 'UPI',
  CHEQUE = 'CHEQUE',
  ONLINE_GATEWAY = 'ONLINE_GATEWAY',
}

/** Tracks pending balances payable to or recoverable from staff (minor units + ISO-4217 currency). */
@Entity({ name: 'staff_dues' })
export class StaffDueEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'due_minor', type: 'integer', default: 0 })
  dueMinor!: number;

  @Column({ name: 'settled_minor', type: 'integer', default: 0 })
  settledMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'notes', type: 'varchar', length: 500, nullable: true })
  notes!: string | null;

  @Column({ name: 'payment_mode', type: 'varchar', length: 32, nullable: true })
  paymentMode!: StaffDuePaymentMode | null;

  @Column({ name: 'last_paid_at', type: 'timestamptz', nullable: true })
  lastPaidAt!: Date | null;

  @Column({ name: 'reference_code', type: 'varchar', length: 80, nullable: true })
  referenceCode!: string | null;

  @Column({ name: 'recorded_by_user_id', type: 'uuid', nullable: true })
  recordedByUserId!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: StaffDueStatus,
    enumName: 'staff_dues_status_enum',
    default: StaffDueStatus.OPEN,
  })
  status!: StaffDueStatus;
}
