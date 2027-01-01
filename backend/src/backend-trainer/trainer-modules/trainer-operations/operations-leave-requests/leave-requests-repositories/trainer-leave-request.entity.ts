// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.trainer_leave_requests (Rules 0G, 39A, 58, 71, 95).
// FLOW: trainer-operations/operations-leave-requests -> TrainerLeaveRequestEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Trainer leave approval lifecycle statuses. */
export enum TrainerLeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

/** Trainer leave request using calendar YYYY-MM-DD start/end dates (Rule 71). */
@Entity({ name: 'trainer_leave_requests' })
export class TrainerLeaveRequestEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date' })
  endDate!: string;

  @Column({ name: 'reason', type: 'varchar', length: 300, nullable: true })
  reason!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: TrainerLeaveStatus,
    enumName: 'tr_leaves_status_enum',
    default: TrainerLeaveStatus.PENDING,
  })
  status!: TrainerLeaveStatus;
}
