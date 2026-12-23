// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.payouts (Rules 0G, 39A, 58, 72, 95).
// FLOW: admin-finance/finance-payouts-management -> PayoutEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Payout disbursement status enum. */
export enum PayoutStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

/** Branch-scoped disbursement payout ledger. */
@Entity({ name: 'payouts' })
export class PayoutEntity extends BaseTenantEntity {
  @Column({ name: 'recipient_name', type: 'varchar', length: 120 })
  recipientName!: string;

  @Column({ name: 'amount_minor', type: 'integer' })
  amountMinor!: number;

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
}
