// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_saas_plans (Rules 39A, 58, 60, 72, 95, 122).
// FLOW: billing-plans-management -> PlatformSaasPlanEntity -> MASTER_DB.platform_saas_plans.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Supported SaaS plan billing cycles. */
export enum SaasBillingCycle {
  MONTHLY = 'MONTHLY',
  ANNUAL = 'ANNUAL',
}

/** Platform SaaS pricing plan catalog in MASTER_DB (BIGINT minor units only — Rules 72, 122). */
@Entity({ name: 'platform_saas_plans' })
export class PlatformSaasPlanEntity extends BaseMasterEntity {
  @Column({ name: 'code', type: 'varchar', length: 40 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 100 })
  name!: string;

  @Column({ name: 'description', type: 'varchar', length: 300, nullable: true })
  description!: string | null;

  @Column({ name: 'price_minor', type: 'bigint', default: 0 })
  priceMinor!: string;

  @Column({ name: 'price_annual_minor', type: 'bigint', default: 0 })
  priceAnnualMinor!: string;

  @Column({ name: 'setup_fee_minor', type: 'bigint', default: 0 })
  setupFeeMinor!: string;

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

  @Column({ name: 'max_staff', type: 'integer', default: 5 })
  maxStaff!: number;

  @Column({ name: 'branch_limit', type: 'integer', default: 1 })
  branchLimit!: number;

  @Column({ name: 'db_limit_gb', type: 'numeric', precision: 10, scale: 2, nullable: true })
  dbLimitGb!: string | null;

  @Column({ name: 'binary_limit_gb', type: 'numeric', precision: 10, scale: 2, nullable: true })
  binaryLimitGb!: string | null;

  @Column({ name: 'features_json', type: 'jsonb', default: () => "'[]'::jsonb" })
  featuresJson!: string[];

  @Column({ name: 'is_public', type: 'boolean', default: true })
  isPublic!: boolean;

  @Column({ name: 'trial_days', type: 'integer', default: 14 })
  trialDays!: number;

  @Column({ name: 'version_number', type: 'integer', default: 1 })
  versionNumber!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}
