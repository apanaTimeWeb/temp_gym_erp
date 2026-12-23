// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.payments (Rules 0G, 39A, 58, 72, 95, 118).
// FLOW: admin-finance/finance-payments -> PaymentEntity (individual payment methods & settled statuses).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Individual payment method enum required by Rule 118. */
export enum PaymentMethod {
  CASH = 'CASH',
  UPI = 'UPI',
  CARD = 'CARD',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CHEQUE = 'CHEQUE',
  ONLINE_GATEWAY = 'ONLINE_GATEWAY',
}

/** Canonical payment status enum (settled = PAID / COMPLETED / SETTLED — Rule 118). */
export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  COMPLETED = 'COMPLETED',
  SETTLED = 'SETTLED',
  PARTIAL = 'PARTIAL',
  FAILED = 'FAILED',
  REVERSED = 'REVERSED',
  REFUNDED = 'REFUNDED',
}

/** Tenant payments ledger row (minor units only). */
@Entity({ name: 'payments' })
export class PaymentEntity extends BaseTenantEntity {
  @Column({ name: 'member_id', type: 'uuid', nullable: true })
  memberId!: string | null;

  @Column({ name: 'amount_minor', type: 'integer' })
  amountMinor!: number;

  @Column({ name: 'fee_minor', type: 'integer', default: 0 })
  feeMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'method', type: 'enum', enum: PaymentMethod, enumName: 'payments_method_enum' })
  method!: PaymentMethod;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PaymentStatus,
    enumName: 'payments_status_enum',
    default: PaymentStatus.PENDING,
  })
  status!: PaymentStatus;

  @Column({ name: 'reference_code', type: 'varchar', length: 80, nullable: true })
  referenceCode!: string | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt!: Date | null;
}
