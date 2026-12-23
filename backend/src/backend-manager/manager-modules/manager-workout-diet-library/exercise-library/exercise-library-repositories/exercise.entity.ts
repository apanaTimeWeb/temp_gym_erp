// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.exercises (Rules 0G, 39A, 58).
// FLOW: manager-workout-diet-library/exercise-library -> ExerciseEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Gym-level exercise library entry. */
@Entity({ name: 'exercises' })
export class ExerciseEntity extends BaseTenantEntity {
  @Column({ name: 'name', type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'muscle_group', type: 'varchar', length: 64 })
  muscleGroup!: string;

  @Column({ name: 'equipment', type: 'varchar', length: 80, nullable: true })
  equipment!: string | null;

  @Column({ name: 'instructions', type: 'text', nullable: true })
  instructions!: string | null;
}
