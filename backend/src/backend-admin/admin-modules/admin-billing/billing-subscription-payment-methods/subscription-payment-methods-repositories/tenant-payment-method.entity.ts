// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.tenant_payment_methods storing tokenized IDs only (Rules 35, 39A, 58).
// FLOW: admin-billing/billing-subscription-payment-methods -> TenantPaymentMethodEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Tokenized SaaS billing payment method registry (ZERO raw PAN/CVV/bank secrets stored!). */
@Entity({ name: 'tenant_payment_methods' })
export class TenantPaymentMethodEntity extends BaseTenantEntity {
  @Column({ name: 'provider', type: 'varchar', length: 40 })
  provider!: string;

  @Column({ name: 'gateway_token_id', type: 'varchar', length: 160 })
  gatewayTokenId!: string;

  @Column({ name: 'brand', type: 'varchar', length: 40, nullable: true })
  brand!: string | null;

  @Column({ name: 'last4', type: 'varchar', length: 4, nullable: true })
  last4!: string | null;

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault!: boolean;
}
