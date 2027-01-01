// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.workout_plans (Rules 0G, 39A, 58, 95).
// FLOW: manager-workout-diet-library/workout-plan-management -> WorkoutPlanEntity (single owner for TENANT_DB.workout_plans).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Canonical workout plan difficulty levels (Rule 95). */
export enum WorkoutPlanLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
}

/** Gym-level workout routine template. */
@Entity({ name: 'workout_plans' })
export class WorkoutPlanEntity extends BaseTenantEntity {
  @Column({ name: 'title', type: 'varchar', length: 140, comment: 'Unique active workout plan title per gym.' })
  title!: string;

  @Column({ name: 'goal', type: 'varchar', length: 80, nullable: true, comment: 'Primary training focus / goal.' })
  goal!: string | null;

  @Column({
    name: 'level',
    type: 'enum',
    enum: WorkoutPlanLevel,
    enumName: 'workout_plans_level_enum',
    default: WorkoutPlanLevel.BEGINNER,
    comment: 'Workout difficulty tier.',
  })
  level!: WorkoutPlanLevel;

  @Column({ name: 'days_count', type: 'integer', default: 1, comment: 'Number of training days in the plan (0..365).' })
  daysCount!: number;

  @Column({ name: 'exercises_count', type: 'integer', default: 0, comment: 'Total exercise count metadata (0..500).' })
  exercisesCount!: number;

  @Column({ name: 'duration', type: 'varchar', length: 40, default: '', comment: 'Human-readable duration label (e.g. 8 weeks).' })
  duration!: string;

  @Column({ name: 'tags', type: 'jsonb', default: () => "'[]'::jsonb", comment: 'Plan classification tags.' })
  tags!: string[];

  @Column({ name: 'is_active', type: 'boolean', default: true, comment: 'Whether the plan template is active for assignment.' })
  isActive!: boolean;

  @Column({ name: 'plan_json', type: 'jsonb', default: () => "'{}'::jsonb", comment: 'Optional structured day-by-day workout schedule JSON.' })
  planJson!: Record<string, unknown>;

  @Column({ name: 'created_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who created the workout plan.' })
  createdById!: string | null;

  @Column({ name: 'updated_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who last updated the workout plan.' })
  updatedById!: string | null;
}
