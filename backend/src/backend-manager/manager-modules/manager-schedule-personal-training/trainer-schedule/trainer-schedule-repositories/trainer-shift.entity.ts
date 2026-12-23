// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.trainer_shifts (Rules 0G, 39A, 58).
// FLOW: manager-schedule-personal-training/trainer-schedule -> TrainerShiftEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Scheduled branch floor shift windows for trainers. */
@Entity({ name: 'trainer_shifts' })
export class TrainerShiftEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'day_of_week', type: 'integer' })
  dayOfWeek!: number;

  @Column({ name: 'start_time', type: 'varchar', length: 5 })
  startTime!: string;

  @Column({ name: 'end_time', type: 'varchar', length: 5 })
  endTime!: string;
}
