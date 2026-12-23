// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_backup_schedules (Rules 39A, 58).
// FLOW: system-ops-backups -> PlatformBackupScheduleEntity -> MASTER_DB.platform_backup_schedules.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Automated backup schedule definitions (gym_id NULL targets MASTER_DB). */
@Entity({ name: 'platform_backup_schedules' })
export class PlatformBackupScheduleEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid', nullable: true })
  gymId!: string | null;

  @Column({ name: 'name', type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'cron_expr', type: 'varchar', length: 64 })
  cronExpr!: string;

  @Column({ name: 'retention_days', type: 'integer', default: 30 })
  retentionDays!: number;

  @Column({ name: 'is_enabled', type: 'boolean', default: true })
  isEnabled!: boolean;
}
