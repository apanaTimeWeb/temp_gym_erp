// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_saas_plans (Rules 39A, 58, 60, 72, 95).
// FLOW: billing-plans-management -> PlatformSaasPlanEntity -> MASTER_DB.platform_saas_plans.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Supported SaaS plan billing cycles. */
export enum SaasBillingCycle {
  MONTHLY = 'MONTHLY',
  ANNUAL = 'ANNUAL',
}

/** Platform SaaS pricing plan catalog in MASTER_DB (minor units only — Rule 72). */
@Entity({ name: 'platform_saas_plans' })
export class PlatformSaasPlanEntity extends BaseMasterEntity {
  @Column({ name: 'code', type: 'varchar', length: 40 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 100 })
  name!: string;

  @Column({ name: 'description', type: 'varchar', length: 300, nullable: true })
  description!: string | null;

  @Column({ name: 'price_minor', type: 'integer', default: 0 })
  priceMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'billing_cycle',
    type: 'enum',
    enum: SaasBillingCycle,
    enumName: 'plat_saas_plan_cycle_enum',
    default: SaasBillingCycle.MONTHLY,
  })
  billingCycle!: SaasBillingCycle;

  @Column({ name: 'member_limit', type: 'integer', default: 100 })
  memberLimit!: number;

  @Column({ name: 'branch_limit', type: 'integer', default: 1 })
  branchLimit!: number;

  @Column({ name: 'features_json', type: 'jsonb', default: () => "'[]'::jsonb" })
  featuresJson!: string[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}
