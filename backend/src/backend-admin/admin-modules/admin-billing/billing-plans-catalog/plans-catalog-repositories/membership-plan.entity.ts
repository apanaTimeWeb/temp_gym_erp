// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.membership_plans (Rules 0G, 39A, 58, 72, 95, 109).
// FLOW: admin-billing/billing-plans-catalog -> MembershipPlanEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Canonical membership plan tier enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum MembershipPlanTier {
  BRONZE = 'BRONZE',
  SILVER = 'SILVER',
  GOLD = 'GOLD',
}

/** Gym-level membership pricing catalog entity (integer minor units & basis points only — Rule 109). */
@Entity({ name: 'membership_plans' })
export class MembershipPlanEntity extends BaseTenantEntity {
  @Column({ name: 'code', type: 'varchar', length: 40 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'description', type: 'varchar', length: 300, nullable: true })
  description!: string | null;

  @Column({ name: 'duration_days', type: 'integer' })
  durationDays!: number;

  @Column({ name: 'price_minor', type: 'integer' })
  priceMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({
    name: 'tier',
    type: 'enum',
    enum: MembershipPlanTier,
    enumName: 'mem_plans_tier_enum',
    default: MembershipPlanTier.BRONZE,
  })
  tier!: MembershipPlanTier;

  @Column({ name: 'price_1_month_minor', type: 'integer', default: 0 })
  price1MonthMinor!: number;

  @Column({ name: 'price_3_month_minor', type: 'integer', default: 0 })
  price3MonthMinor!: number;

  @Column({ name: 'price_6_month_minor', type: 'integer', default: 0 })
  price6MonthMinor!: number;

  @Column({ name: 'price_12_month_minor', type: 'integer', default: 0 })
  price12MonthMinor!: number;

  @Column({ name: 'price_custom_minor', type: 'integer', nullable: true })
  priceCustomMinor!: number | null;

  @Column({ name: 'features', type: 'jsonb', default: () => `'[]'::jsonb` })
  features!: string[];

  @Column({ name: 'freeze_allowed', type: 'boolean', default: false })
  freezeAllowed!: boolean;

  @Column({ name: 'joining_fee_minor', type: 'integer', default: 0 })
  joiningFeeMinor!: number;

  @Column({ name: 'pt_sessions_included', type: 'integer', default: 0 })
  ptSessionsIncluded!: number;

  @Column({ name: 'tax_rate_bps', type: 'integer', default: 0 })
  taxRateBps!: number;
}
