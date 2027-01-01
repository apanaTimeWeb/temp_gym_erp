// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_backups (Rules 39A, 58, 95, 115).
// FLOW: system-ops-backups -> PlatformBackupEntity -> MASTER_DB.platform_backups.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import { PlatformBackupStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';

export { PlatformBackupStatus };

/**
 * Backup snapshot artifact ledger pointing to private object storage keys (never public URLs — Rule 32).
 * AI Notes: gym_id NULL targets MASTER_DB; storage_ready becomes true ONLY once the worker uploads to private S3.
 */
@Entity({ name: 'platform_backups' })
export class PlatformBackupEntity extends BaseMasterEntity {
  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Owning platform_gyms UUID; NULL represents a global MASTER_DB backup.',
  })
  gymId!: string | null;

  @Column({
    name: 'schedule_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional FK to platform_backup_schedules when triggered by a schedule.',
  })
  scheduleId!: string | null;

  @Column({
    name: 'database_name',
    type: 'varchar',
    length: 128,
    nullable: true,
    comment:
      'Target PostgreSQL database name captured at trigger time (e.g. MASTER_DB or tenant db_name).',
  })
  databaseName!: string | null;

  @Column({
    name: 'object_key',
    type: 'varchar',
    length: 255,
    comment: 'Private S3 object key (never original filename or public URL).',
  })
  objectKey!: string;

  @Column({
    name: 'storage_ready',
    type: 'boolean',
    default: false,
    comment: 'True strictly after worker verifies uploaded pg_dump object exists in private S3.',
  })
  storageReady!: boolean;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformBackupStatus,
    enumName: 'plat_backup_status_enum',
    default: PlatformBackupStatus.PENDING,
    comment: 'Execution lifecycle state (PENDING | RUNNING | COMPLETED | FAILED).',
  })
  status!: PlatformBackupStatus;

  @Column({
    name: 'size_bytes',
    type: 'bigint',
    default: 0,
    comment:
      'Compressed backup artifact size in bytes (stored as string to preserve BIGINT precision).',
  })
  sizeBytes!: string;

  @Column({
    name: 'completed_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp when worker completed snapshot upload; NULL while pending/running.',
  })
  completedAt!: Date | null;
}
