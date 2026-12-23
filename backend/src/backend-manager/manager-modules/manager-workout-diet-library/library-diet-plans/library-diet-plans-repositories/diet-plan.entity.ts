// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.diet_plans (Rules 0G, 39A, 58).
// FLOW: manager-workout-diet-library/library-diet-plans -> DietPlanEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Gym-level nutrition/diet plan template. */
@Entity({ name: 'diet_plans' })
export class DietPlanEntity extends BaseTenantEntity {
  @Column({ name: 'title', type: 'varchar', length: 140 })
  title!: string;

  @Column({ name: 'calories_target', type: 'integer', nullable: true })
  caloriesTarget!: number | null;

  @Column({ name: 'plan_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  planJson!: Record<string, unknown>;
}
