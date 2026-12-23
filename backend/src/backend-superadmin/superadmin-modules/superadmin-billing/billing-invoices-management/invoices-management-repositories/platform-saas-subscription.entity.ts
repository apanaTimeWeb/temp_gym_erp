// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_saas_subscriptions (Rules 39A, 58, 72, 95).
// FLOW: billing-invoices-management -> PlatformSaasSubscriptionEntity -> MASTER_DB.platform_saas_subscriptions.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Lifecycle states for tenant SaaS subscriptions. */
export enum SaasSubscriptionStatus {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  PAST_DUE = 'PAST_DUE',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

/** Active/historical SaaS subscription contract per gym tenant (minor units only). */
@Entity({ name: 'platform_saas_subscriptions' })
export class PlatformSaasSubscriptionEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: SaasSubscriptionStatus,
    enumName: 'plat_saas_sub_status_enum',
    default: SaasSubscriptionStatus.TRIAL,
  })
  status!: SaasSubscriptionStatus;

  @Column({ name: 'auto_renew', type: 'boolean', default: true })
  autoRenew!: boolean;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ name: 'amount_minor', type: 'integer', default: 0 })
  amountMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;
}
