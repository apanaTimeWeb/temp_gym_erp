// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.assigned_workout_plans (Rules 0G, 39A, 58, 71).
// FLOW: manager-workout-diet-library/workout-plan-management -> AssignedWorkoutPlanEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Binds a workout_plan template to a member with calendar start/end dates. */
@Entity({ name: 'assigned_workout_plans' })
export class AssignedWorkoutPlanEntity extends BaseTenantEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'workout_plan_id', type: 'uuid' })
  workoutPlanId!: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate!: string | null;
}
