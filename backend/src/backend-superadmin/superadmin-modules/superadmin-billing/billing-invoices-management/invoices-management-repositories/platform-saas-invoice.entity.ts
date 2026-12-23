// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_saas_invoices (Rules 39A, 58, 72, 95).
// FLOW: billing-invoices-management -> PlatformSaasInvoiceEntity -> MASTER_DB.platform_saas_invoices.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Lifecycle statuses for platform SaaS billing invoices. */
export enum SaasInvoiceStatus {
  DRAFT = 'DRAFT',
  ISSUED = 'ISSUED',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  VOID = 'VOID',
}

/** Platform SaaS invoice ledger table with explicit minor-unit breakdown (Rule 72). */
@Entity({ name: 'platform_saas_invoices' })
export class PlatformSaasInvoiceEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'subscription_id', type: 'uuid', nullable: true })
  subscriptionId!: string | null;

  @Column({ name: 'invoice_number', type: 'varchar', length: 64 })
  invoiceNumber!: string;

  @Column({ name: 'subtotal_minor', type: 'integer', default: 0 })
  subtotalMinor!: number;

  @Column({ name: 'discount_minor', type: 'integer', default: 0 })
  discountMinor!: number;

  @Column({ name: 'tax_minor', type: 'integer', default: 0 })
  taxMinor!: number;

  @Column({ name: 'total_minor', type: 'integer', default: 0 })
  totalMinor!: number;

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

  @Column({ name: 'due_at', type: 'timestamptz', nullable: true })
  dueAt!: Date | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt!: Date | null;
}
