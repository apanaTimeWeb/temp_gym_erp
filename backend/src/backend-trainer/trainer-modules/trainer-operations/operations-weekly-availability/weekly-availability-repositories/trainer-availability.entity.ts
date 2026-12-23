// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.trainer_availability (Rules 0G, 39A, 58).
// FLOW: trainer-operations/operations-weekly-availability -> TrainerAvailabilityEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Trainer recurring weekly availability slot table. */
@Entity({ name: 'trainer_availability' })
export class TrainerAvailabilityEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'day_of_week', type: 'integer' })
  dayOfWeek!: number;

  @Column({ name: 'start_time', type: 'varchar', length: 5 })
  startTime!: string;

  @Column({ name: 'end_time', type: 'varchar', length: 5 })
  endTime!: string;

  @Column({ name: 'is_available', type: 'boolean', default: true })
  isAvailable!: boolean;
}
