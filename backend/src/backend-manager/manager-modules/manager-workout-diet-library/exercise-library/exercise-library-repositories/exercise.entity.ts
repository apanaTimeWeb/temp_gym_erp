// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.exercises (Rules 0G, 39A, 58, 95).
// FLOW: manager-workout-diet-library/exercise-library -> ExerciseEntity (single owner for TENANT_DB.exercises).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Canonical exercise difficulty levels (Rule 95). */
export enum ExerciseDifficulty {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
}

/** Gym-scoped exercise library entry. */
@Entity({ name: 'exercises' })
export class ExerciseEntity extends BaseTenantEntity {
  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Unique active exercise name per gym.' })
  name!: string;

  @Column({ name: 'muscle_group', type: 'varchar', length: 64, comment: 'Primary muscle group (backward-compatible column).' })
  muscleGroup!: string;

  @Column({ name: 'muscle_groups', type: 'jsonb', default: () => "'[]'::jsonb", comment: 'Full list of target muscle groups.' })
  muscleGroups!: string[];

  @Column({ name: 'equipment', type: 'varchar', length: 80, nullable: true, comment: 'Equipment required (e.g. Barbell, Dumbbell, Bodyweight).' })
  equipment!: string | null;

  @Column({
    name: 'difficulty',
    type: 'enum',
    enum: ExerciseDifficulty,
    enumName: 'exercises_difficulty_enum',
    default: ExerciseDifficulty.BEGINNER,
    comment: 'Exercise difficulty tier.',
  })
  difficulty!: ExerciseDifficulty;

  @Column({ name: 'category', type: 'varchar', length: 64, nullable: true, comment: 'Optional category (Strength, Cardio, Mobility).' })
  category!: string | null;

  @Column({ name: 'instructions', type: 'text', nullable: true, comment: 'Optional form cues and coaching instructions.' })
  instructions!: string | null;

  @Column({ name: 'created_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who created the exercise.' })
  createdById!: string | null;

  @Column({ name: 'updated_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who last updated the exercise.' })
  updatedById!: string | null;
}
