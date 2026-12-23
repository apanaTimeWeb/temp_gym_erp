// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.payrolls (Rules 0G, 39A, 58, 71, 72, 95).
// FLOW: admin-finance/finance-payroll-management -> PayrollEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Payroll run settlement status enum. */
export enum PayrollStatus {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
}

/** Monthly staff payroll ledger keyed by (staff_id, period_month YYYY-MM). */
@Entity({ name: 'payrolls' })
export class PayrollEntity extends BaseTenantEntity {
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
}
