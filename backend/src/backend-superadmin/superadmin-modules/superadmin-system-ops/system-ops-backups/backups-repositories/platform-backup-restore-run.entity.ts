// RESPONSIBILITY: Owns immutable TypeORM entity for MASTER_DB.platform_backup_restore_runs (Rules 39A, 58, 95, 115).
// FLOW: system-ops-backups -> PlatformBackupRestoreRunEntity -> MASTER_DB.platform_backup_restore_runs.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import { PlatformBackupRestoreStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';

/**
 * Immutable restore & restore-verification ledger backing /backups/:id/restore and /backups/health.restoreHistory.
 * AI Notes: Rows are inserted as PENDING when queued and updated strictly by the restore worker.
 */
@Entity({ name: 'platform_backup_restore_runs' })
export class PlatformBackupRestoreRunEntity extends BaseMasterEntity {
  @Column({
    name: 'backup_id',
    type: 'uuid',
    comment: 'FK to platform_backups.id referencing the snapshot requested for restore.',
  })
  backupId!: string;

  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional FK to platform_gyms.id; NULL for MASTER_DB restore runs.',
  })
  gymId!: string | null;

  @Column({
    name: 'scope',
    type: 'varchar',
    length: 160,
    comment: 'Human-readable restore target scope (tenant gym name or MASTER_DB).',
  })
  scope!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformBackupRestoreStatus,
    enumName: 'plat_backup_restore_status_enum',
    default: PlatformBackupRestoreStatus.PENDING,
    comment: 'Restore execution state (PENDING | RUNNING | PASSED | FAILED).',
  })
  status!: PlatformBackupRestoreStatus;

  @Column({
    name: 'duration_minutes',
    type: 'integer',
    default: 0,
    comment: 'Elapsed restore duration in whole minutes (>= 0).',
  })
  durationMinutes!: number;

  @Column({
    name: 'requested_by_user_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional FK to users.id identifying the Superadmin who queued the restore.',
  })
  requestedByUserId!: string | null;

  @Column({
    name: 'completed_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC completion timestamp recorded by restore worker; NULL while queued/running.',
  })
  completedAt!: Date | null;
}
