// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_saas_invoices (Rules 39A, 58, 72, 95, 122).
// FLOW: billing-invoices-management -> PlatformSaasInvoiceEntity -> MASTER_DB.platform_saas_invoices.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Lifecycle statuses for platform SaaS billing invoices. */
export enum SaasInvoiceStatus {
  DRAFT = 'DRAFT',
  ISSUED = 'ISSUED',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  FAILED = 'FAILED',
  VOID = 'VOID',
}

/** Classification of SaaS invoice billing origin matching FE SaaSInvoiceSchema. */
export enum SaasInvoiceType {
  RECURRING = 'RECURRING',
  ONE_TIME = 'ONE_TIME',
  SETUP_FEE = 'SETUP_FEE',
}

/** Platform SaaS invoice ledger table with explicit BIGINT minor-unit breakdown (Rules 72, 122). */
@Entity({ name: 'platform_saas_invoices' })
export class PlatformSaasInvoiceEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'subscription_id', type: 'uuid', nullable: true })
  subscriptionId!: string | null;

  @Column({ name: 'invoice_number', type: 'varchar', length: 64 })
  invoiceNumber!: string;

  @Column({ name: 'subtotal_minor', type: 'bigint', default: 0 })
  subtotalMinor!: string;

  @Column({ name: 'discount_minor', type: 'bigint', default: 0 })
  discountMinor!: string;

  @Column({ name: 'tax_minor', type: 'bigint', default: 0 })
  taxMinor!: string;

  @Column({ name: 'total_minor', type: 'bigint', default: 0 })
  totalMinor!: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: SaasInvoiceStatus,
    enumName: 'plat_saas_inv_status_enum',
    default: SaasInvoiceStatus.DRAFT,
  })
  status!: SaasInvoiceStatus;

  @Column({
    name: 'invoice_type',
    type: 'enum',
    enum: SaasInvoiceType,
    enumName: 'plat_saas_inv_type_enum',
    default: SaasInvoiceType.RECURRING,
  })
  invoiceType!: SaasInvoiceType;

  @Column({ name: 'plan_name', type: 'varchar', length: 100, nullable: true })
  planName!: string | null;

  @Column({ name: 'payment_method', type: 'varchar', length: 40, nullable: true })
  paymentMethod!: string | null;

  @Column({ name: 'reference_number', type: 'varchar', length: 100, nullable: true })
  referenceNumber!: string | null;

  @Column({ name: 'notes', type: 'varchar', length: 500, nullable: true })
  notes!: string | null;

  @Column({ name: 'issued_at', type: 'timestamptz', nullable: true })
  issuedAt!: Date | null;

  @Column({ name: 'due_at', type: 'timestamptz', nullable: true })
  dueAt!: Date | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt!: Date | null;

  @Column({ name: 'pdf_object_key', type: 'varchar', length: 512, nullable: true })
  pdfObjectKey!: string | null;

  @Column({ name: 'recovery_attempts', type: 'integer', default: 0 })
  recoveryAttempts!: number;

  @Column({ name: 'next_retry_at', type: 'timestamptz', nullable: true })
  nextRetryAt!: Date | null;

  @Column({ name: 'failure_reason', type: 'varchar', length: 255, nullable: true })
  failureReason!: string | null;
}
