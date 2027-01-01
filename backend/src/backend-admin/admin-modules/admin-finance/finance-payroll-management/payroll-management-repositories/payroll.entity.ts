// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.payrolls (Rules 0G, 39A, 58, 71, 72, 95, 109, 118).
// FLOW: admin-finance/finance-payroll-management -> PayrollEntity (exact pending = total - paid CHECK enforced).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical payroll run settlement status enum (Rule 95). */
export enum PayrollStatus {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
}

/** Canonical individual payroll disbursement modes (Rule 118). */
export enum PayrollPaymentMode {
  CASH = 'CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
  UPI = 'UPI',
  CHEQUE = 'CHEQUE',
  ONLINE_GATEWAY = 'ONLINE_GATEWAY',
}

/** Monthly staff payroll record keyed uniquely by active `(staff_id, period_month)`. */
@Entity({ name: 'payrolls' })
export class PayrollEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'period_month', type: 'varchar', length: 7 })
  periodMonth!: string;

  @Column({ name: 'total_minor', type: 'integer', default: 0 })
  totalMinor!: number;

  @Column({ name: 'paid_minor', type: 'integer', default: 0 })
  paidMinor!: number;

  @Column({ name: 'pending_minor', type: 'integer', default: 0 })
  pendingMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PayrollStatus,
    enumName: 'payrolls_status_enum',
    default: PayrollStatus.PENDING,
  })
  status!: PayrollStatus;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt!: Date | null;

  @Column({ name: 'payment_mode', type: 'varchar', length: 32, nullable: true })
  paymentMode!: PayrollPaymentMode | null;

  @Column({ name: 'notes', type: 'varchar', length: 300, nullable: true })
  notes!: string | null;

  @Column({ name: 'reference_code', type: 'varchar', length: 80, nullable: true })
  referenceCode!: string | null;
}
