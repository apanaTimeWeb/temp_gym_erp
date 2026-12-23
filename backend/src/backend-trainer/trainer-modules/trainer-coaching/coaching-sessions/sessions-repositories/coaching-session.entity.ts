// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.coaching_sessions (Rules 0G, 39A, 58, 95).
// FLOW: trainer-coaching/coaching-sessions -> CoachingSessionEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Coaching session execution lifecycle statuses. */
export enum CoachingSessionStatus {
  SCHEDULED = 'SCHEDULED',
  COMPLETED = 'COMPLETED',
  MISSED = 'MISSED',
  CANCELLED = 'CANCELLED',
}

/** Branch-scoped 1:1 or group coaching session log. */
@Entity({ name: 'coaching_sessions' })
export class CoachingSessionEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'trainer_staff_id', type: 'uuid' })
  trainerStaffId!: string;

  @Column({ name: 'scheduled_at', type: 'timestamptz' })
  scheduledAt!: Date;

  @Column({ name: 'duration_minutes', type: 'integer', default: 60 })
  durationMinutes!: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: CoachingSessionStatus,
    enumName: 'coach_sess_status_enum',
    default: CoachingSessionStatus.SCHEDULED,
  })
  status!: CoachingSessionStatus;

  @Column({ name: 'notes', type: 'varchar', length: 500, nullable: true })
  notes!: string | null;
}
