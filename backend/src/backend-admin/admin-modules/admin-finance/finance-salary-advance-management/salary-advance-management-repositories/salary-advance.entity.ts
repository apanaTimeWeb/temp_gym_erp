// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.salary_advances (Rules 0G, 39A, 58, 72, 95, 109, 118).
// FLOW: admin-finance/finance-salary-advance-management -> SalaryAdvanceEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical salary advance workflow status enum (Rule 95). */
export enum SalaryAdvanceStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  DISBURSED = 'DISBURSED',
  RECOVERED = 'RECOVERED',
  REJECTED = 'REJECTED',
}

/** Canonical individual salary advance disbursement modes (Rule 118). */
export enum SalaryAdvancePaymentMode {
  CASH = 'CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
  UPI = 'UPI',
  CHEQUE = 'CHEQUE',
  ONLINE_GATEWAY = 'ONLINE_GATEWAY',
}

/** Staff salary advance ledger (positive integer minor units + ISO-4217 currency). */
@Entity({ name: 'salary_advances' })
export class SalaryAdvanceEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'amount_minor', type: 'integer' })
  amountMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'reason', type: 'varchar', length: 300, nullable: true })
  reason!: string | null;

  @Column({ name: 'notes', type: 'varchar', length: 500, nullable: true })
  notes!: string | null;

  @Column({ name: 'payment_mode', type: 'varchar', length: 32, nullable: true })
  paymentMode!: SalaryAdvancePaymentMode | null;

  @Column({ name: 'disbursed_at', type: 'timestamptz', nullable: true })
  disbursedAt!: Date | null;

  @Column({ name: 'reference_code', type: 'varchar', length: 80, nullable: true })
  referenceCode!: string | null;

  @Column({ name: 'recorded_by_user_id', type: 'uuid', nullable: true })
  recordedByUserId!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: SalaryAdvanceStatus,
    enumName: 'salary_advances_status_enum',
    default: SalaryAdvanceStatus.PENDING,
  })
  status!: SalaryAdvanceStatus;
}
