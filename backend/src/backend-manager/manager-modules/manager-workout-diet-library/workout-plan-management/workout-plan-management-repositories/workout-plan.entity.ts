// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.workout_plans (Rules 0G, 39A, 58).
// FLOW: manager-workout-diet-library/workout-plan-management -> WorkoutPlanEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Gym-level workout routine template. */
@Entity({ name: 'workout_plans' })
export class WorkoutPlanEntity extends BaseTenantEntity {
  @Column({ name: 'title', type: 'varchar', length: 140 })
  title!: string;

  @Column({ name: 'goal', type: 'varchar', length: 80, nullable: true })
  goal!: string | null;

  @Column({ name: 'plan_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  planJson!: Record<string, unknown>;
}
