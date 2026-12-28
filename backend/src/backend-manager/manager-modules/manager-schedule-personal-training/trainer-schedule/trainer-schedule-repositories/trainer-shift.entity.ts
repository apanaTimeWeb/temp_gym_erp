// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.trainer_shifts (Rules 0G, 39A, 58, 95).
// FLOW: manager-schedule-personal-training/trainer-schedule -> TrainerShiftEntity (single owner for TENANT_DB.trainer_shifts).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Trainer shift lifecycle statuses (DB SCREAMING_SNAKE_CASE; maps to FE wire Active/Off/Leave). */
export enum TrainerShiftStatus {
  ACTIVE = 'ACTIVE',
  OFF = 'OFF',
  LEAVE = 'LEAVE',
}

/** Scheduled branch floor shift windows for trainers (day_of_week 0=Sun..6=Sat). */
@Entity({ name: 'trainer_shifts' })
export class TrainerShiftEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid', comment: 'FK ref to TENANT_DB.staff.id.' })
  staffId!: string;

  @Column({ name: 'day_of_week', type: 'integer', comment: 'Weekday index 0=Sunday through 6=Saturday.' })
  dayOfWeek!: number;

  @Column({ name: 'start_time', type: 'varchar', length: 5, comment: '24-hour shift start time (HH:MM).' })
  startTime!: string;

  @Column({ name: 'end_time', type: 'varchar', length: 5, comment: '24-hour shift end time (HH:MM, > start_time).' })
  endTime!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: TrainerShiftStatus,
    enumName: 'trainer_shifts_status_enum',
    default: TrainerShiftStatus.ACTIVE,
    comment: 'Shift status (ACTIVE, OFF, LEAVE).',
  })
  status!: TrainerShiftStatus;

  @Column({ name: 'notes', type: 'varchar', length: 500, nullable: true, comment: 'Optional shift handover/leave notes.' })
  notes!: string | null;

  @Column({ name: 'location', type: 'varchar', length: 120, nullable: true, comment: 'Optional floor/zone location label.' })
  location!: string | null;

  @Column({ name: 'substitute_staff_id', type: 'uuid', nullable: true, comment: 'Optional substitute trainer FK ref to staff.id.' })
  substituteStaffId!: string | null;

  @Column({ name: 'created_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who created the shift.' })
  createdById!: string | null;

  @Column({ name: 'updated_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who last updated the shift.' })
  updatedById!: string | null;
}
