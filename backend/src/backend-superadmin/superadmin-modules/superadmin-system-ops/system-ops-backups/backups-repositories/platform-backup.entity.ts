// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_backups (Rules 39A, 58, 95).
// FLOW: system-ops-backups -> PlatformBackupEntity -> MASTER_DB.platform_backups.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Backup execution statuses. */
export enum PlatformBackupStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/** Backup snapshot artifact ledger pointing to private object storage keys (never public URLs — Rule 32). */
@Entity({ name: 'platform_backups' })
export class PlatformBackupEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid', nullable: true })
  gymId!: string | null;

  @Column({ name: 'schedule_id', type: 'uuid', nullable: true })
  scheduleId!: string | null;

  @Column({ name: 'object_key', type: 'varchar', length: 255 })
  objectKey!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformBackupStatus,
    enumName: 'plat_backup_status_enum',
    default: PlatformBackupStatus.PENDING,
  })
  status!: PlatformBackupStatus;

  @Column({ name: 'size_bytes', type: 'bigint', default: 0 })
  sizeBytes!: string;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null;
}
