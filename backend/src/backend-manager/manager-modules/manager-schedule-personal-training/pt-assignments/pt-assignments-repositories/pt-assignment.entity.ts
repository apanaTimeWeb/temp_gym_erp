// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.pt_assignments (Rules 0G, 39A, 58, 72, 95).
// FLOW: manager-schedule-personal-training/pt-assignments -> PtAssignmentEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Personal-training assignment lifecycle statuses. */
export enum PtAssignmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

/** Assigns a member to a trainer under a PT package. */
@Entity({ name: 'pt_assignments' })
export class PtAssignmentEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'trainer_staff_id', type: 'uuid' })
  trainerStaffId!: string;

  @Column({ name: 'package_id', type: 'uuid' })
  packageId!: string;

  @Column({ name: 'remaining_sessions', type: 'integer', default: 0 })
  remainingSessions!: number;

  @Column({ name: 'price_minor', type: 'integer', default: 0 })
  priceMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PtAssignmentStatus,
    enumName: 'pt_assignments_status_enum',
    default: PtAssignmentStatus.ACTIVE,
  })
  status!: PtAssignmentStatus;
}
