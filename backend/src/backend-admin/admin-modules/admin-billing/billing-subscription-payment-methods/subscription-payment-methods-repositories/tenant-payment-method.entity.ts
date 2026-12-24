// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.tenant_payment_methods storing tokenized IDs only (Rules 35, 39A, 58, 95).
// FLOW: admin-billing/billing-subscription-payment-methods -> TenantPaymentMethodEntity (ZERO raw PAN/CVV/bank secrets).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Canonical payment method classification enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum TenantPaymentMethodType {
  CARD = 'CARD',
  UPI = 'UPI',
  NETBANKING = 'NETBANKING',
}

/** Tokenized SaaS billing payment method registry (never exposes gateway_token_id in API responses). */
@Entity({ name: 'tenant_payment_methods' })
export class TenantPaymentMethodEntity extends BaseTenantEntity {
  @Column({ name: 'provider', type: 'varchar', length: 40 })
  provider!: string;

  @Column({ name: 'gateway_token_id', type: 'varchar', length: 160 })
  gatewayTokenId!: string;

  @Column({
    name: 'method_type',
    type: 'enum',
    enum: TenantPaymentMethodType,
    enumName: 'tenant_pm_type_enum',
    default: TenantPaymentMethodType.CARD,
  })
  methodType!: TenantPaymentMethodType;

  @Column({ name: 'brand', type: 'varchar', length: 40, nullable: true })
  brand!: string | null;

  @Column({ name: 'last4', type: 'varchar', length: 4, nullable: true })
  last4!: string | null;

  @Column({ name: 'upi_id_masked', type: 'varchar', length: 120, nullable: true })
  upiIdMasked!: string | null;

  @Column({ name: 'bank_name', type: 'varchar', length: 120, nullable: true })
  bankName!: string | null;

  @Column({ name: 'expiry_month', type: 'smallint', nullable: true })
  expiryMonth!: number | null;

  @Column({ name: 'expiry_year', type: 'smallint', nullable: true })
  expiryYear!: number | null;

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault!: boolean;
}
