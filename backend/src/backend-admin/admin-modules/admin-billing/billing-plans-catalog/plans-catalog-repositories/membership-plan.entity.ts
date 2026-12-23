// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.membership_plans (Rules 0G, 39A, 58, 72).
// FLOW: admin-billing/billing-plans-catalog -> MembershipPlanEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Gym-level membership pricing catalog entity (minor units only). */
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
}
