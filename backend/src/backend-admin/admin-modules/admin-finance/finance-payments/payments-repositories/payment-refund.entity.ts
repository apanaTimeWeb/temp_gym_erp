// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.payment_refunds (Rules 0G, 39A, 58, 72, 95, 119).
// FLOW: admin-finance/finance-payments -> PaymentRefundEntity (links reversal_journal_id to ledger_entries).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Refund settlement lifecycle statuses. */
export enum PaymentRefundStatus {
  PENDING = 'PENDING',
  PROCESSED = 'PROCESSED',
  DISBURSED = 'DISBURSED',
  FAILED = 'FAILED',
}

/** Payment refund tracking table enforcing bidirectional ledger reversal traceability (Rule 119). */
@Entity({ name: 'payment_refunds' })
export class PaymentRefundEntity extends BaseBranchEntity {
  @Column({ name: 'payment_id', type: 'uuid' })
  paymentId!: string;

  @Column({ name: 'amount_minor', type: 'integer' })
  amountMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PaymentRefundStatus,
    enumName: 'payment_refunds_status_enum',
    default: PaymentRefundStatus.PENDING,
  })
  status!: PaymentRefundStatus;

  @Column({ name: 'reason', type: 'varchar', length: 300, nullable: true })
  reason!: string | null;

  @Column({ name: 'reversal_journal_id', type: 'uuid', nullable: true })
  reversalJournalId!: string | null;

  @Column({ name: 'processed_at', type: 'timestamptz', nullable: true })
  processedAt!: Date | null;
}
