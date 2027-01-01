// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.payouts (Rules 0G, 39A, 58, 72, 95, 109).
// FLOW: admin-finance/finance-payouts-management -> PayoutEntity (BIGINT settlement snapshot columns + logical approvedBy UUID).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical payout disbursement status enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum PayoutStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

/** Branch-scoped disbursement payout record with BIGINT P&L snapshot components. */
@Entity({ name: 'payouts' })
export class PayoutEntity extends BaseBranchEntity {
  @Column({ name: 'recipient_name', type: 'varchar', length: 120 })
  recipientName!: string;

  @Column({ name: 'period_month', type: 'varchar', length: 7, nullable: true })
  periodMonth!: string | null;

  @Column({ name: 'amount_minor', type: 'integer' })
  amountMinor!: number;

  @Column({ name: 'gross_revenue_minor', type: 'bigint', default: '0' })
  grossRevenueMinor!: string;

  @Column({ name: 'staff_payroll_minor', type: 'bigint', default: '0' })
  staffPayrollMinor!: string;

  @Column({ name: 'operational_expenses_minor', type: 'bigint', default: '0' })
  operationalExpensesMinor!: string;

  @Column({ name: 'platform_fee_minor', type: 'bigint', default: '0' })
  platformFeeMinor!: string;

  @Column({ name: 'net_profit_minor', type: 'bigint', default: '0' })
  netProfitMinor!: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PayoutStatus,
    enumName: 'payouts_status_enum',
    default: PayoutStatus.PENDING,
  })
  status!: PayoutStatus;

  @Column({ name: 'reference_code', type: 'varchar', length: 80, nullable: true })
  referenceCode!: string | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt!: Date | null;

  @Column({ name: 'approved_by_user_id', type: 'uuid', nullable: true })
  approvedByUserId!: string | null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt!: Date | null;

  @Column({ name: 'rejection_reason', type: 'varchar', length: 300, nullable: true })
  rejectionReason!: string | null;
}
