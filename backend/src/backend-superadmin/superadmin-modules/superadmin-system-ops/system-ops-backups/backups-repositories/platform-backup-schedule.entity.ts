// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_backup_schedules (Rules 39A, 58, 115).
// FLOW: system-ops-backups -> PlatformBackupScheduleEntity -> MASTER_DB.platform_backup_schedules.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/**
 * Automated backup schedule definitions (gym_id NULL targets MASTER_DB).
 * AI Notes: UQ_plat_bkp_sched_global_act guarantees at most one active global schedule row.
 */
@Entity({ name: 'platform_backup_schedules' })
export class PlatformBackupScheduleEntity extends BaseMasterEntity {
  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Owning platform_gyms UUID; NULL represents the single global schedule.',
  })
  gymId!: string | null;

  @Column({
    name: 'name',
    type: 'varchar',
    length: 120,
    comment: 'Human-readable schedule label.',
  })
  name!: string;

  @Column({
    name: 'cron_expr',
    type: 'varchar',
    length: 64,
    comment: 'Five-field numeric cron expression (UTC scheduler basis).',
  })
  cronExpr!: string;

  @Column({
    name: 'retention_days',
    type: 'integer',
    default: 30,
    comment: 'Whole-day retention window enforced by backup pruning worker (1-365).',
  })
  retentionDays!: number;

  @Column({
    name: 'is_enabled',
    type: 'boolean',
    default: true,
    comment: 'True when automated scheduling is active.',
  })
  isEnabled!: boolean;
}
