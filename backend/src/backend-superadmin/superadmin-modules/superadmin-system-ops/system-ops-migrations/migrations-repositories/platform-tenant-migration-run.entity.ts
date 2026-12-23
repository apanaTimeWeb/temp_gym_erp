// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_tenant_migration_runs (Rules 39, 39A, 58, 95).
// FLOW: system-ops-migrations -> PlatformTenantMigrationRunEntity -> MASTER_DB.platform_tenant_migration_runs.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Execution outcomes for tenant database schema migration rollouts. */
export enum TenantMigrationRunStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
}

/** Immutable audit ledger tracking schema migrations executed against each tenant database. */
@Entity({ name: 'platform_tenant_migration_runs' })
export class PlatformTenantMigrationRunEntity extends BaseImmutableEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'from_version', type: 'varchar', length: 32, nullable: true })
  fromVersion!: string | null;

  @Column({ name: 'to_version', type: 'varchar', length: 32 })
  toVersion!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: TenantMigrationRunStatus,
    enumName: 'plat_mig_run_status_enum',
    default: TenantMigrationRunStatus.PENDING,
  })
  status!: TenantMigrationRunStatus;

  @Column({ name: 'error_summary', type: 'text', nullable: true })
  errorSummary!: string | null;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt!: Date | null;
}
